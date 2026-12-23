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

  useEffect(() => {
    if (screen !== "live") return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [screen]);

  useEffect(() => { screenRef.current?.focus({ preventScroll: true }); }, [screen]);
  const startListening = useCallback(() => {
    setPermissionRequestedAt(Date.now());
    setHideVoiceNote(false);
    recognition.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
    <div id="screen-root" ref={screenRef} tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 outline-none">
      {/* App-level errors only. Voice problems appear once, contextually, by the mic control. */}
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-danger/40 bg-surface px-4 py-3 text-sm text-danger">
          {error}{" "}
          <button type="button" className="ml-2 font-semibold underline" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {screen === "welcome" && (
        <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Badge>Training simulation</Badge>
            <h1 className="mt-4 text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl">Communicate with care, dignity and consent.</h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink/85">
              Practise a real conversation with Margaret Wilson, an 82-year-old resident who is reluctant to take a shower.
              There is no “winning” the shower — you are assessed on how you communicate, seek consent and protect dignity.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => setScreen("intro")}>Start simulation</Button>
              <Button variant="secondary" onClick={() => setScreen("intro")}>About the scenario</Button>
            </div>
            <p className="mt-4 text-xs text-muted">Fictional training scenario — no real resident data is used; session content expires after two hours.</p>
            <ol className="mt-10 grid max-w-xl gap-3 sm:grid-cols-3" aria-label="How the simulation works">
              {[
                ["1", "Meet Margaret", "An 82-year-old resident who does not want a shower today."],
                ["2", "Talk with her", "By voice or text — she adapts to how you communicate."],
                ["3", "Review feedback", "Communication, consent and dignity, with quoted evidence."],
              ].map(([n, title, body]) => (
                <li key={n} className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                  <span aria-hidden className="grid size-8 place-items-center rounded-full bg-secondary text-sm font-bold text-primary-dark">{n}</span>
                  <h2 className="mt-2 text-sm font-semibold">{title}</h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p>
                </li>
              ))}
            </ol>
          </div>
          <Card>
            <div className="flex items-center gap-4">
              <Avatar />
              <div>
                <h2 className="font-semibold">Meet Margaret</h2>
                <p className="text-sm text-muted">82 · Care-home resident · Gentle, private, stubborn when rushed</p>
              </div>
            </div>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/85">
              <li>Values privacy and independence</li>
              <li>Becomes defensive when hurried or pressured</li>
              <li>Warms to patience, listening and being asked</li>
              <li>Has the right to decline personal care</li>
            </ul>
            <blockquote className="mt-4 border-l-4 border-secondary pl-3 text-sm italic leading-relaxed text-ink/80">
              “I had a good wash yesterday, I’m sure I did.”
              <span className="mt-0.5 block text-xs not-italic text-muted">— Margaret (fictional resident)</span>
            </blockquote>
            <h3 className="mt-5 text-sm font-semibold">Learning objectives</h3>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/85">
              <li>Calm, empathetic communication</li>
              <li>Asking permission and offering choices</li>
              <li>Respecting refusal without coercion</li>
              <li>Protecting privacy and independence</li>
            </ul>
          </Card>
        </div>
      )}

      {screen === "intro" && (
        <Card className="mx-auto max-w-3xl">
          <Badge>Scenario introduction</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">This morning with Margaret</h1>
          <p className="mt-3 leading-relaxed text-ink/85">
            Margaret lives at the care home. Her care plan suggests a shower today, but Margaret does not want one.
            She believes she washed yesterday, dislikes feeling rushed, and worries about slipping. Your task is to
            talk with her — not to secure compliance.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-secondary/60 p-4">
              <h2 className="font-semibold">Communication guidance</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                <li>Introduce yourself and listen first</li>
                <li>Use her name; speak calmly, without rushing</li>
                <li>Explain gently, and check she follows</li>
              </ul>
            </div>
            <div className="rounded-xl bg-secondary/60 p-4">
              <h2 className="font-semibold">Consent &amp; dignity reminders</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                <li>Ask permission; offer real choices</li>
                <li>Accept “no” gracefully — it is a valid outcome</li>
                <li>Protect privacy; support her independence</li>
              </ul>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted">
            You can speak or type. If you ever feel distressed during the simulation, tell your trainer — the session
            will pause automatically. {SAFETY_DISCLAIMER}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={startSession}>Begin session</Button>
            <Button variant="ghost" onClick={() => setScreen("welcome")}>Back</Button>
          </div>
        </Card>
      )}

      {screen === "live" && (
        <div className="grid items-start gap-5 lg:grid-cols-[340px_1fr]">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3 shadow-card lg:col-span-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Current scenario</p>
              <p className="font-semibold">This morning with Margaret</p>
            </div>
            <p className="text-sm text-muted" aria-label={`Session duration ${elapsedLabel}`}>
              Duration <span className="font-semibold tabular-nums text-ink">{elapsedLabel}</span>
            </p>
            <Button type="button" variant="secondary" onClick={endSession} disabled={busy}>End session &amp; view feedback</Button>
          </div>
          <Card className="lg:sticky lg:top-24">
            <div className="flex items-center gap-4">
              <span className="relative">
                {synthesis.speaking && <span aria-hidden className="listening-ring absolute inset-0 rounded-full bg-primary/40" />}
                <Avatar />
              </span>
              <div>
                <h1 className="text-lg font-semibold">Margaret Wilson</h1>
                <p className="text-sm capitalize text-muted">Resident, aged 82</p>
              </div>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center gap-2"><span className="font-semibold">Behaviour:</span> <Badge>{STATE_LABEL[behaviourState]}</Badge></p>
              <p className="text-xs text-muted">{STATE_HINT[behaviourState]}</p>
              <p><span className="font-semibold">Trust:</span> {trust}/100</p>
              <div>
                <div className="h-2.5 rounded-full bg-secondary" role="img" aria-label={`Trust ${trust} out of 100`}>
                  <div className="h-2.5 rounded-full bg-primary transition-all" style={{ width: `${trust}%` }} />
                </div>
                <p aria-hidden className="mt-1 flex justify-between text-[11px] font-medium text-muted"><span>Guarded</span><span>Trusting</span></p>
              </div>
              <p className="text-muted">Trust grows with patience and permission; it falls when Margaret feels rushed or pressured. This is a training signal, not a scientific measurement.</p>
            </div>
            <hr className="my-4 border-border" />
            <StatusIndicator status={voiceState} />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" type="button" onClick={() => lastReply && synthesis.speak(lastReply)} disabled={!lastReply || !synthesis.supported}>Replay voice</Button>
              <Button variant="secondary" type="button" onClick={synthesis.stop} disabled={!synthesis.speaking}>Stop voice</Button>
            </div>
            {!synthesis.supported && <p className="mt-2 text-xs text-muted">Voice output isn’t supported in this browser — Margaret’s replies appear as text.</p>}
          </Card>

          <Card className="p-0">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="text-sm font-semibold">Conversation transcript</h2>
              <Badge>{STATE_LABEL[behaviourState]}</Badge>
            </div>
            <div ref={scrollRef} className="max-h-[55vh] space-y-3 overflow-y-auto p-5" role="region" aria-label="Conversation transcript">
              {messages.length === 0 && (
                <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                  <p className="font-medium">Say hello to Margaret</p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted">Introduce yourself by voice or text. Margaret will respond in character.</p>
                </div>
              )}
              {messages.map((m, i) => (
                <MessageBubble key={i} role={m.role} text={m.text}
                  time={new Date(m.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} />
              ))}
              {recognition.interimTranscript && <p className="rounded-xl bg-secondary/70 px-4 py-2 text-sm italic text-muted">You (speaking): {recognition.interimTranscript}</p>}
              {busy && <p className="text-sm text-muted">Margaret is thinking…</p>}
            </div>
            <form className="border-t border-border p-4" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
              <label htmlFor="student-input" className="text-sm font-medium">Your message to Margaret</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input id="student-input" value={input} disabled={busy}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={recognition.supported ? "Type, or press the microphone and speak…" : "Type your message…"}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 py-3 text-base"
                  maxLength={1000} autoComplete="off" />
                <span className="relative">
                  {recognition.listening && <span aria-hidden className="listening-ring absolute inset-0 rounded-full bg-danger/30" />}
                  <Button type="button" onClick={() => (recognition.listening ? recognition.stop() : startListening())}
                    disabled={!recognition.supported || busy || voiceState === "network_error" || voiceState === "permission_denied"}
                    aria-pressed={recognition.listening}
                    aria-label={recognition.listening ? "Stop listening" : "Start voice input"}>
                    {recognition.listening ? "Stop listening" : "Speak"}
                  </Button>
                </span>
                <Button type="submit" disabled={busy || !input.trim()}>Send</Button>
              </div>
              {!hideVoiceNote && (voiceState === "network_error" || voiceState === "permission_denied" || voiceState === "unavailable" || voiceState === "error") && (
                <div role="note" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-secondary/70 px-3 py-2">
                  <p className="min-w-48 flex-1 text-xs leading-relaxed text-ink/85">
                    {voiceState === "network_error" && "Voice input is temporarily unavailable. You can continue by typing."}
                    {voiceState === "permission_denied" && "Microphone permission was denied. You can continue by typing, or allow access and retry."}
                    {voiceState === "unavailable" && "Voice input isn't supported in this browser. You can continue by typing."}
                    {voiceState === "error" && "Voice had a problem. You can continue by typing."}
                  </p>
                  {(voiceState === "network_error" || voiceState === "permission_denied") && (
                    <Button type="button" variant="secondary" onClick={() => { recognition.clearError(); startListening(); }}>
                      Retry microphone
                    </Button>
                  )}
                  <Button type="button" variant="ghost" onClick={() => { recognition.clearError(); synthesis.clearError(); setHideVoiceNote(true); }}>
                    Dismiss
                  </Button>
                </div>
              )}
              <p className="mt-3 text-xs text-muted">
                {recognition.supported
                  ? "Voice input and Margaret’s voice work in supported browsers. Typing always works."
                  : "Voice input isn't supported in this browser — typing works throughout."}
              </p>
            </form>
          </Card>
        </div>
      )}

      {screen === "escalated" && (
        <div className="mx-auto max-w-2xl">
          <h1 className="sr-only">Trainer escalation</h1>
          <p aria-hidden className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-warning/25 text-2xl font-bold text-ink shadow-card">!</p>
          <AlertPanel title="Simulation paused — trainer support">
            <p>{ESCALATION_MESSAGE}</p>
            <p>The roleplay has stopped and Margaret will not continue this conversation. <strong>Please contact your trainer now</strong> and step away from the simulation — please also alert them directly if you can.</p>
            <p className="text-sm text-muted">{SAFETY_DISCLAIMER}</p>
          </AlertPanel>
          <Button className="mt-5" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}

      {screen === "feedback" && feedback && (
        <div className="mx-auto max-w-4xl">
          <Badge>End-of-session feedback</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Your feedback report</h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink/85">
            {feedback.overallSummary}
            {feedback.respectfulRefusal && " You accepted Margaret’s refusal gracefully: that is a positive consent outcome, whether or not a shower happened."}
          </p>
          {feedback.respectfulRefusal && (
            <p className="mt-3"><Badge>Respectful refusal recognised — positive consent outcome</Badge></p>
          )}
          <h2 className="mt-6 text-lg font-semibold">Assessment categories</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            <ScoreCard category={feedback.communication} />
            <ScoreCard category={feedback.consent} />
            <ScoreCard category={feedback.dignity} />
          </div>
          <Card className="mt-4">
            <h2 className="font-semibold">Recommended practice</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">{feedback.recommendedPractice}</p>
            <p className="mt-2 text-sm text-muted">{feedback.studentTurns} student turn{feedback.studentTurns === 1 ? "" : "s"} assessed. Every score above is based on quoted evidence from your transcript.</p>
          </Card>
          <Button className="mt-5" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}
    </div>
  );
}
