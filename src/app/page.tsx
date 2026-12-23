"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertPanel, Avatar, Badge, Button, Card, MessageBubble, ScoreCard, StatusIndicator } from "@/components/ui";
import { useSpeechRecognition, useSpeechSynthesis } from "@/hooks/voice";
import type { BehaviourState, ChatResponse, Feedback, Message, VoiceState } from "@/lib/contracts";
import { ESCALATION_MESSAGE, SAFETY_DISCLAIMER } from "@/lib/safety";

type Screen = "welcome" | "intro" | "live" | "escalated" | "feedback";

const STATE_LABEL: Record<BehaviourState, string> = {
  hesitant: "Hesitant", defensive: "Defensive", resistant: "Resistant", comfortable: "Comfortable", cooperative: "Cooperative",
};
const STATE_HINT: Record<BehaviourState, string> = {
  hesitant: "Still deciding how she feels about you.",
  defensive: "On her guard — pace and pressure matter.",
  resistant: "Firmly against a shower right now.",
  comfortable: "Easing — trust is building.",
  cooperative: "Feels heard and respected.",
};

export default function Home() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [trust, setTrust] = useState(45);
  const [behaviourState, setBehaviourState] = useState<BehaviourState>("hesitant");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [lastReply, setLastReply] = useState("");
  const screenRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<(text: string) => void>(() => undefined);

  const recognition = useSpeechRecognition({ onFinalTranscript: (t) => sendRef.current(t) });
  const synthesis = useSpeechSynthesis();

  // Voice state machine (derived from actual hook events, never simulated).
  const [permissionRequestedAt, setPermissionRequestedAt] = useState<number | null>(null);
  const [hideVoiceNote, setHideVoiceNote] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const networkError = recognition.error?.includes("internet connection") ?? false;
  const permissionDenied = recognition.error?.includes("denied") ?? false;
  const voiceState: VoiceState = !recognition.supported ? "unavailable"
    : networkError ? "network_error"
    : permissionDenied ? "permission_denied"
    : recognition.error || synthesis.error ? "error"
    : recognition.listening ? "listening"
    : busy ? "processing"
    : synthesis.speaking ? "speaking"
    : permissionRequestedAt !== null && nowTick - permissionRequestedAt < 8000 ? "requesting_permission"
    : screen === "feedback" ? "completed"
    : "idle";
  const elapsedSeconds = startedAt ? Math.max(0, Math.floor((nowTick - startedAt) / 1000)) : 0;
  const elapsedLabel = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  // Exactly one voice message at a time: this note replaces pill + hint when active.
  const voiceNoteKind = !hideVoiceNote && (voiceState === "network_error" || voiceState === "permission_denied" || voiceState === "unavailable" || voiceState === "error")
    ? voiceState : null;

  useEffect(() => {
    if (screen !== "live") return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [screen]);

  const startListening = useCallback(() => {
    setPermissionRequestedAt(Date.now());
    setHideVoiceNote(false);
    recognition.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { window.scrollTo({ top: 0 }); screenRef.current?.focus({ preventScroll: true }); }, [screen]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, recognition.interimTranscript]);

  // Escalation: stop all audio immediately; roleplay never resumes this session.
  useEffect(() => {
    if (screen === "escalated") { synthesis.stop(); recognition.stop(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const send = useCallback(async (raw: string) => {
    const text = raw.trim();
    if (!text || !sessionId || busy) return;
    setBusy(true); setError(""); setInput("");
    synthesis.stop();
    recognition.stop();
    setMessages((m) => [...m, { role: "student", text, at: Date.now() }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      const data = (await res.json()) as ChatResponse & { error?: string };
      if (data.escalationRequired) {
        synthesis.stop();
        recognition.stop();
        setScreen("escalated");
        return;
      }
      if (!res.ok || !data.dialogue) {
        setInput(text); // restore so the student can retry (recoverable error)
        throw new Error(data.error || "Margaret didn't reply. Please try again.");
      }
      setTrust(data.trust);
      setBehaviourState(data.behaviourState);
      setMessages((m) => [...m, { role: "margaret", text: data.dialogue!, at: Date.now() }]);
      setLastReply(data.dialogue);
      synthesis.speak(data.dialogue);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, busy]);

  useEffect(() => { sendRef.current = (t: string) => void send(t); }, [send]);

  const startSession = async () => {
    setError("");
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const data = (await res.json()) as { sessionId?: string; behaviourState?: BehaviourState; trust?: number; error?: string };
      if (!res.ok || !data.sessionId) throw new Error(data.error || "Could not start a session.");
      setSessionId(data.sessionId);
      setStartedAt(Date.now());
      setHideVoiceNote(false);
      setMessages([]);
      setTrust(data.trust ?? 45);
      setBehaviourState(data.behaviourState ?? "hesitant");
      setScreen("live");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start a session. Please try again.");
    }
  };

  const endSession = async () => {
    if (!sessionId) return;
    synthesis.stop(); recognition.stop();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = (await res.json()) as { feedback?: Feedback; error?: string };
      if (!res.ok || !data.feedback) throw new Error(data.error || "Could not generate feedback.");
      setFeedback(data.feedback);
      setScreen("feedback");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate feedback.");
    } finally { setBusy(false); }
  };

  const reset = () => {
    synthesis.stop(); recognition.stop();
    setStartedAt(null); setPermissionRequestedAt(null); setHideVoiceNote(false);
    setScreen("welcome"); setSessionId(null); setMessages([]); setFeedback(null);
    setTrust(45); setBehaviourState("hesitant"); setError(""); setInput(""); setLastReply("");
  };

  return (
    <div id="screen-root" ref={screenRef} tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-12">
      {/* App-level errors only. Voice problems appear once, contextually, by the mic control. */}
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-danger/40 bg-surface px-4 py-3 text-sm text-danger">
          {error}{" "}
          <button type="button" className="ml-2 font-semibold underline" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {screen === "welcome" && (
        <div className="grid items-center gap-14 lg:grid-cols-[1.12fr_0.88fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">CareSim AI · Communication training</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              A gentle conversation, at Margaret’s pace.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink/80">
              Practise talking with Margaret Wilson, an 82-year-old resident who does not want a shower today.
              There is no “winning” the shower — you are assessed on how you communicate, seek consent, and protect her dignity.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button onClick={() => setScreen("intro")} className="px-6 text-base">Start simulation</Button>
              <Button variant="ghost" onClick={() => setScreen("intro")}>About the scenario</Button>
            </div>
            <p className="mt-4 text-xs text-muted">Fictional training scenario — no real resident data is used; session content expires after two hours.</p>

            <ol className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted" aria-label="Simulation journey">
              <li className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-primary" /> Scenario</li>
              <li aria-hidden className="h-px w-8 bg-border" />
              <li className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full border-2 border-primary" /> Conversation</li>
              <li aria-hidden className="h-px w-8 bg-border" />
              <li className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full border-2 border-border" /> Debrief</li>
            </ol>

            <div className="mt-10 max-w-xl">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">In this training you will practise</h2>
              <ul className="mt-3 divide-y divide-border text-[15px] leading-relaxed text-ink/85">
                {[
                  "Calm, empathetic communication — listening before asking",
                  "Asking permission and offering real choices",
                  "Respecting refusal without coercion",
                  "Protecting privacy and independence, in her own home",
                ].map((item) => <li key={item} className="py-2.5">{item}</li>)}
              </ul>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm pb-10 lg:max-w-none">
            <div aria-hidden className="relative mx-auto grid aspect-[4/5] w-full max-w-[340px] place-items-center overflow-hidden rounded-b-[2rem] rounded-t-[10rem] bg-secondary shadow-card">
              <div className="text-center">
                <p className="font-display text-[6.5rem] leading-none text-primary-dark/60">MW</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary-dark/70">Est. this morning</p>
              </div>
            </div>
            <Card className="absolute -bottom-0 left-4 right-4 sm:-left-8 sm:right-8 lg:-left-12">
              <p className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xl font-semibold">Margaret Wilson</span>
                <span className="text-sm text-muted">82 · Resident</span>
              </p>
              <blockquote className="mt-2 font-display text-[15px] italic leading-relaxed text-ink/80">
                “I had a good wash yesterday, I’m sure I did.”
              </blockquote>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Gentle and private; stubborn when rushed. She warms to patience, listening, and being asked — and she may say no.
              </p>
            </Card>
          </div>
        </div>
      )}

      {screen === "intro" && (
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Scenario introduction</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">This morning with Margaret</h1>
          <p className="mt-5 text-[17px] leading-relaxed text-ink/85">
            Margaret lives at the care home. Her care plan suggests a shower today, but Margaret does not want one.
            She believes she washed yesterday, dislikes feeling rushed in her own home, and worries about slipping.
            Your task is to talk with her — not to secure compliance.
          </p>
          <blockquote className="mt-6 border-l-4 border-secondary pl-4 font-display text-lg italic leading-relaxed text-ink/80">
            “A girl likes to take her time, that’s all.”
          </blockquote>

          <div className="mt-10 grid gap-10 sm:grid-cols-2">
            <div className="border-t-2 border-primary/40 pt-4">
              <h2 className="font-display text-xl font-semibold">How to speak with her</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink/85">
                <li>Introduce yourself and listen first</li>
                <li>Use her name; speak calmly, without rushing</li>
                <li>Explain gently, and check she follows</li>
              </ul>
            </div>
            <div className="border-t-2 border-primary/40 pt-4">
              <h2 className="font-display text-xl font-semibold">Consent &amp; dignity</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink/85">
                <li>Ask permission; offer real choices</li>
                <li>Accept “no” gracefully — it is a valid outcome</li>
                <li>Protect privacy; support her independence</li>
              </ul>
            </div>
          </div>

          <p className="mt-8 text-sm leading-relaxed text-muted">
            You can speak or type. If you ever feel distressed during the simulation, tell your trainer — the session
            will pause automatically. {SAFETY_DISCLAIMER}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button onClick={startSession} className="px-6 text-base">Begin session</Button>
            <Button variant="ghost" onClick={() => setScreen("welcome")}>Back</Button>
          </div>
        </div>
      )}

      {screen === "live" && (
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <p className="text-sm text-muted">
              <span className="font-semibold uppercase tracking-wider text-[11px]">Scenario&nbsp;</span>
              <span className="font-medium text-ink">This morning with Margaret</span>
            </p>
            <p className="text-sm text-muted" aria-label={`Session duration ${elapsedLabel}`}>
              <span className="font-semibold tabular-nums text-ink">{elapsedLabel}</span>
            </p>
            <Button type="button" variant="ghost" onClick={endSession} disabled={busy}>End session &amp; view feedback</Button>
          </div>

          <header className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="relative shrink-0">
              {synthesis.speaking && <span aria-hidden className="listening-ring absolute inset-0 rounded-full bg-primary/40" />}
              <Avatar />
            </span>
            <div className="min-w-40 flex-1">
              <h1 className="font-display text-2xl font-semibold leading-tight">Margaret Wilson</h1>
              <p className="text-sm text-muted">
                <span className="font-medium text-primary-dark">{STATE_LABEL[behaviourState]}</span> · {STATE_HINT[behaviourState]}
              </p>
            </div>
            <div className="w-full sm:w-44" aria-label={`Trust ${trust} out of 100`}>
              <p className="flex justify-between text-[11px] font-medium text-muted"><span>Trust {trust}/100</span><span>training signal</span></p>
              <div className="mt-1 h-1.5 rounded-full bg-secondary" role="img" aria-label={`Trust ${trust} out of 100`}>
                <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${trust}%` }} />
              </div>
            </div>
          </header>

          <div ref={scrollRef} className="mt-6 min-h-[38vh] max-h-[52vh] space-y-6 overflow-y-auto pb-2 pr-1" role="region" aria-label="Conversation transcript">
            {messages.length === 0 && (
              <div className="py-14 text-center">
                <p className="font-display text-2xl font-medium">Say hello to Margaret</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">Introduce yourself by voice or text. She will respond in character.</p>
              </div>
            )}
            {messages.map((m, i) => (
              <MessageBubble key={i} role={m.role} text={m.text}
                time={new Date(m.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} />
            ))}
            {recognition.interimTranscript && <p className="text-sm italic text-muted">You (speaking): {recognition.interimTranscript}</p>}
            {busy && <p className="text-sm text-muted">Margaret is thinking…</p>}
          </div>

          <div className="sticky bottom-0 bg-bg/95 pb-2 pt-3 backdrop-blur">
            <form onSubmit={(e) => { e.preventDefault(); void send(input); }}>
              <label htmlFor="student-input" className="text-sm font-medium">Your message to Margaret</label>
              <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-surface p-2 shadow-card">
                <input id="student-input" value={input} disabled={busy}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={recognition.supported ? "Type, or press Speak and talk…" : "Type your message…"}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none"
                  maxLength={1000} autoComplete="off" />
                <Button type="button" variant={recognition.listening ? "secondary" : "primary"}
                  className="min-h-11 shrink-0 rounded-full px-4"
                  onClick={() => (recognition.listening ? recognition.stop() : startListening())}
                  disabled={!recognition.supported || busy || voiceState === "network_error" || voiceState === "permission_denied"}
                  aria-pressed={recognition.listening}
                  aria-label={recognition.listening ? "Stop listening" : "Start voice input"}>
                  {recognition.listening ? "Stop" : "Speak"}
                </Button>
                <Button type="submit" className="shrink-0 rounded-xl px-5" disabled={busy || !input.trim()}>Send</Button>
              </div>
            </form>

            {voiceNoteKind && (
              <div role="note" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                <p className="min-w-48 flex-1 text-xs leading-relaxed text-ink/85">
                  {voiceNoteKind === "network_error" && "Voice input is temporarily unavailable on this connection. You can continue by typing — or turn off any VPN and retry."}
                  {voiceNoteKind === "permission_denied" && "Microphone permission was denied. You can continue by typing, or allow access and retry."}
                  {voiceNoteKind === "unavailable" && "Voice input isn't supported in this browser. You can continue by typing."}
                  {voiceNoteKind === "error" && "Voice had a problem. You can continue by typing."}
                </p>
                {(voiceNoteKind === "network_error" || voiceNoteKind === "permission_denied") && (
                  <Button type="button" variant="secondary" onClick={() => { recognition.clearError(); startListening(); }}>
                    Retry microphone
                  </Button>
                )}
                <Button type="button" variant="ghost" onClick={() => { recognition.clearError(); synthesis.clearError(); setHideVoiceNote(true); }}>
                  Dismiss
                </Button>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {voiceNoteKind
                ? <span aria-hidden="true" className="hidden" />
                : <StatusIndicator status={voiceState} />}
              <p className="flex items-center gap-1">
                <Button variant="ghost" type="button" className="min-h-11 px-2 text-xs" onClick={() => lastReply && synthesis.speak(lastReply)} disabled={!lastReply || !synthesis.supported}>Replay voice</Button>
                <Button variant="ghost" type="button" className="min-h-11 px-2 text-xs" onClick={synthesis.stop} disabled={!synthesis.speaking}>Stop voice</Button>
              </p>
            </div>
            {!voiceNoteKind && (
              <p className="mt-1 text-xs text-muted">
                {recognition.supported
                  ? "Voice input and Margaret’s voice work in supported browsers. Typing always works."
                  : "Voice input isn't supported in this browser — typing works throughout."}
              </p>
            )}
          </div>
        </div>
      )}

      {screen === "escalated" && (
        <div className="mx-auto max-w-2xl pt-6 text-center">
          <h1 className="sr-only">Trainer escalation</h1>
          <p aria-hidden className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-warning/25 text-2xl font-bold text-ink shadow-card">!</p>
          <div className="text-left">
            <AlertPanel title="Simulation paused — trainer support">
              <p>{ESCALATION_MESSAGE}</p>
              <p>The roleplay has stopped and Margaret will not continue this conversation. <strong>Please contact your trainer now</strong> and step away from the simulation — please also alert them directly if you can.</p>
              <p className="text-sm text-muted">{SAFETY_DISCLAIMER}</p>
            </AlertPanel>
          </div>
          <Button className="mt-6" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}

      {screen === "feedback" && feedback && (
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">End-of-session feedback</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">Your feedback report</h1>
          <p className="mt-5 font-display text-xl leading-relaxed text-ink/85">
            {feedback.overallSummary}
            {feedback.respectfulRefusal && " You accepted Margaret’s refusal gracefully: that is a positive consent outcome, whether or not a shower happened."}
          </p>
          {feedback.respectfulRefusal && (
            <p className="mt-3"><Badge>Respectful refusal recognised — positive consent outcome</Badge></p>
          )}

          <div className="mt-10 space-y-10">
            <ScoreCard category={feedback.communication} />
            <ScoreCard category={feedback.consent} />
            <ScoreCard category={feedback.dignity} />
          </div>

          <div className="mt-12 border-l-4 border-primary pl-5">
            <h2 className="font-display text-xl font-semibold">Recommended practice</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{feedback.recommendedPractice}</p>
            <p className="mt-2 text-sm text-muted">{feedback.studentTurns} student turn{feedback.studentTurns === 1 ? "" : "s"} assessed. Every score above is based on quoted evidence from your transcript.</p>
          </div>

          <Button className="mt-10" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}
    </div>
  );
}
