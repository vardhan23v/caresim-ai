"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertPanel, Avatar, Badge, Button, Card, MessageBubble, ScoreCard, StatusIndicator } from "@/components/ui";
import type { Assessment, Message } from "@/lib/types";

type Screen = "welcome" | "intro" | "live" | "escalated" | "feedback";
type VoiceStatus = "idle" | "listening" | "processing" | "speaking" | "error";

interface ChatResult {
  escalated?: boolean; message?: string; reply?: string; trust?: number; mood?: string; safetyNote?: string | null; error?: string;
}

const speechSupported = () =>
  typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

export default function Home() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [interim, setInterim] = useState("");
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [trust, setTrust] = useState(35);
  const [mood, setMood] = useState("wary, still reluctant about a shower");
  const [error, setError] = useState("");
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [lastReply, setLastReply] = useState("");
  const [busy, setBusy] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, interim]);

  const speak = useCallback((text: string) => {
    setLastReply(text);
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => /en[-_]GB/i.test(v.lang) && /female|zira|google uk/i.test(v.name))
      || window.speechSynthesis.getVoices().find((v) => /en[-_]GB/i.test(v.lang));
    if (voice) u.voice = voice;
    u.onstart = () => setStatus("speaking");
    u.onend = () => setStatus((s) => (s === "speaking" ? "idle" : s));
    u.onerror = () => setStatus((s) => (s === "speaking" ? "idle" : s));
    window.speechSynthesis.speak(u);
  }, []);

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setStatus((s) => (s === "speaking" ? "idle" : s));
  }, []);

  const startSession = async () => {
    setError("");
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const data = (await res.json()) as { sessionId?: string; error?: string };
      if (!res.ok || !data.sessionId) throw new Error(data.error || "Could not start a session.");
      setSessionId(data.sessionId);
      setScreen("live");
      const greeting = "Oh, hello dear. Margaret Wilson, that's me. You've come about… a shower, is it? I told the last girl — I had a good wash yesterday, I'm sure I did.";
      setMessages([{ role: "margaret", text: greeting, at: Date.now() }]);
      speak(greeting);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start a session. Please try again.");
    }
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || !sessionId || busy) return;
    setBusy(true); setError(""); setInput(""); setInterim("");
    stopSpeaking();
    setMessages((m) => [...m, { role: "student", text, at: Date.now() }]);
    setStatus("processing");
    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      const data = (await res.json()) as ChatResult;
      if (data.escalated) {
        stopSpeaking();
        setScreen("escalated");
        return;
      }
      if (!res.ok || !data.reply) throw new Error(data.error || "Margaret didn't reply. Please try again.");
      if (typeof data.trust === "number") setTrust(data.trust);
      if (data.mood) setMood(data.mood);
      setMessages((m) => [...m, { role: "margaret", text: data.reply!, at: Date.now() }]);
      setStatus("idle");
      speak(data.reply);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  };

  const toggleListening = () => {
    if (status === "listening") { recognitionRef.current?.stop(); return; }
    if (!speechSupported()) { setError("Voice input isn't supported in this browser — please type your message instead."); return; }
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-GB"; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (ev: SRResultEvent) => {
      let finals = "", live = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const alt = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals += alt; else live += alt;
      }
      setInterim(live);
      if (finals.trim()) { setInterim(""); setStatus("idle"); void send(finals); }
    };
    rec.onerror = () => { setStatus("error"); setInterim(""); setError("Voice recognition had a problem — please type your message instead."); };
    rec.onend = () => { setInterim(""); setStatus((s) => (s === "listening" ? "idle" : s)); recognitionRef.current = null; };
    recognitionRef.current = rec;
    stopSpeaking();
    rec.start();
    setStatus("listening");
  };

  const endSession = async () => {
    if (!sessionId) return;
    stopSpeaking();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/assess", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = (await res.json()) as { assessment?: Assessment; error?: string };
      if (!res.ok || !data.assessment) throw new Error(data.error || "Could not generate feedback.");
      setAssessment(data.assessment);
      setScreen("feedback");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate feedback.");
    } finally { setBusy(false); }
  };

  const reset = () => {
    stopSpeaking(); recognitionRef.current?.stop();
    setScreen("welcome"); setSessionId(null); setMessages([]); setAssessment(null);
    setStatus("idle"); setTrust(35); setError(""); setInput(""); setLastReply("");
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-danger/40 bg-white px-4 py-3 text-sm text-danger">
          {error} <button type="button" className="ml-2 font-semibold underline" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {screen === "welcome" && (
        <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Badge>Training simulation</Badge>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight">Communicate with care, dignity and consent.</h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink/85">
              Practise a real conversation with Margaret Wilson, an 82-year-old resident who is reluctant to take a shower.
              There is no “winning” the shower — you are assessed on how you communicate, seek consent and protect dignity.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => setScreen("intro")}>Start simulation</Button>
              <Button variant="secondary" onClick={() => setScreen("intro")}>How it works</Button>
            </div>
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
            will pause automatically. Automated detection is a safety aid, not a clinical judgement.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={startSession} disabled={busy}>{busy ? "Starting…" : "Begin session"}</Button>
            <Button variant="ghost" onClick={() => setScreen("welcome")}>Back</Button>
          </div>
        </Card>
      )}

      {screen === "live" && (
        <div className="grid items-start gap-5 lg:grid-cols-[340px_1fr]">
          <Card className="lg:sticky lg:top-4">
            <div className="flex items-center gap-4">
              <span className="relative">
                {status === "speaking" && <span aria-hidden className="listening-ring absolute inset-0 rounded-full bg-primary/40" />}
                <Avatar />
              </span>
              <div>
                <h1 className="text-lg font-semibold">Margaret Wilson</h1>
                <p className="text-sm capitalize text-muted">Resident, aged 82</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p><span className="font-semibold">Current mood:</span> <span className="capitalize">{mood}</span></p>
              <p><span className="font-semibold">Trust:</span> {trust}/100</p>
              <div className="h-2 rounded-full bg-secondary" role="img" aria-label={`Trust ${trust} out of 100`}>
                <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${trust}%` }} />
              </div>
              <p className="text-muted">Trust grows with patience and permission; it falls when Margaret feels rushed or pressured.</p>
            </div>
            <hr className="my-4 border-border" />
            <StatusIndicator status={status} />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" type="button" onClick={() => lastReply && speak(lastReply)} disabled={!lastReply}>Replay voice</Button>
              <Button variant="secondary" type="button" onClick={stopSpeaking} disabled={status !== "speaking"}>Stop voice</Button>
            </div>
          </Card>

          <Card className="p-0">
            <div ref={scrollRef} className="max-h-[55vh] space-y-3 overflow-y-auto p-5" aria-live="polite" aria-label="Conversation transcript">
              {messages.map((m, i) => <MessageBubble key={i} role={m.role} text={m.text} />)}
              {interim && <p className="rounded-xl bg-secondary/70 px-4 py-2 text-sm italic text-muted">You (speaking): {interim}</p>}
              {status === "processing" && <p className="text-sm text-muted">Margaret is thinking…</p>}
            </div>
            <form
              className="border-t border-border p-4"
              onSubmit={(e) => { e.preventDefault(); void send(input); }}
            >
              <label htmlFor="student-input" className="text-sm font-medium">Your message to Margaret</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  id="student-input" value={input} disabled={busy}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={speechSupported() ? "Type, or press the microphone and speak…" : "Type your message…"}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 py-2.5 text-[15px]"
                  maxLength={1000} autoComplete="off"
                />
                <span className="relative">
                  {status === "listening" && <span aria-hidden className="listening-ring absolute inset-0 rounded-full bg-danger/30" />}
                  <Button type="button" variant={status === "listening" ? "danger" : "primary"} onClick={toggleListening}
                    aria-pressed={status === "listening"} aria-label={status === "listening" ? "Stop listening" : "Start voice input"}>
                    {status === "listening" ? "Stop" : "🎙 Speak"}
                  </Button>
                </span>
                <Button type="submit" disabled={busy || !input.trim()}>Send</Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted">
                  {speechSupported() ? "Voice input and Margaret's voice work in supported browsers. Typing always works." : "Voice input isn't supported in this browser — typing works throughout."}
                </p>
                <Button type="button" variant="ghost" onClick={endSession} disabled={busy}>End session &amp; view feedback</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {screen === "escalated" && (
        <div className="mx-auto max-w-2xl">
          <AlertPanel title="Simulation paused — trainer support">
            <p>The roleplay has stopped and Margaret will not continue this conversation. A trainer has been notified (in this training deployment, please also alert your trainer directly).</p>
            <p><strong>Please contact your trainer now</strong> and step away from the simulation. Look after yourself first — you can return to training when you are ready.</p>
            <p className="text-sm text-muted">This automated pause is a safety aid only and is not a diagnosis or clinical judgement.</p>
          </AlertPanel>
          <Button className="mt-5" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}

      {screen === "feedback" && assessment && (
        <div className="mx-auto max-w-4xl">
          <Badge>End-of-session feedback</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Your feedback report</h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink/85">
            Scores are derived from the words in your transcript — every point below quotes evidence from the conversation.
            {assessment.respectfulRefusal
              ? " You accepted Margaret's refusal gracefully: that is a positive consent outcome, whether or not a shower happened."
              : " Reaching a shower was never the goal; how you communicated matters more."}
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {assessment.categories.map((c) => <ScoreCard key={c.category} category={c} />)}
          </div>
          <Card className="mt-4">
            <h2 className="font-semibold">Recommended practice</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">
              Repeat the scenario focusing on your lowest-scoring category above. Try again when Margaret declines:
              acknowledge her decision warmly and offer an alternative (a wash, a cup of tea, or simply sitting together).
            </p>
            <p className="mt-2 text-sm text-muted">{assessment.studentTurns} student turn{assessment.studentTurns === 1 ? "" : "s"} assessed.</p>
          </Card>
          <Button className="mt-5" onClick={reset}>Return to welcome screen</Button>
        </div>
      )}
    </div>
  );
}

// Minimal local typings for the Web Speech API (not in TS DOM lib by default).
interface SRResultEvent extends Event { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }
interface SR {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((ev: SRResultEvent) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void;
}
