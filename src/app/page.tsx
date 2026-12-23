"use client";

// Phase 1 only: foundation + UI screens with honest placeholder states.
// Gemini conversation (Phase 2), memory/behaviour (Phase 3), voice (Phase 4),
// safety engine (Phase 5) and assessment (Phase 6) are NOT implemented yet —
// controls for them are disabled and labelled with their future phase.

import { useEffect, useRef, useState } from "react";
import { AlertPanel, Avatar, Badge, Button, Card, ScoreCard, StatusIndicator } from "@/components/ui";

type Screen = "welcome" | "intro" | "live" | "escalated" | "feedback";

const PHASE_NOTE = "Coming in a later phase — this Phase 1 build is UI and layout only.";

export default function Home() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const screenRef = useRef<HTMLDivElement>(null);

  // Screen changes unmount the clicked button; move focus to the new screen
  // container so keyboard/screen-reader users are not dropped at <body>.
  useEffect(() => { screenRef.current?.focus({ preventScroll: true }); }, [screen]);

  return (
    <div ref={screenRef} tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 outline-none">
      {screen === "welcome" && (
        <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Badge>Training simulation · Phase 1 UI preview</Badge>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight">Communicate with care, dignity and consent.</h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink/85">
              Practise a real conversation with Margaret Wilson, an 82-year-old resident who is reluctant to take a shower.
              There is no “winning” the shower — you will be assessed on how you communicate, seek consent and protect dignity.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => setScreen("intro")}>Start simulation</Button>
              <Button variant="secondary" onClick={() => setScreen("intro")}>About the scenario</Button>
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
          <p className="mt-4 text-sm text-muted">{PHASE_NOTE} The “Begin session” button below opens the Phase 1 conversation layout for review.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => setScreen("live")}>Begin session</Button>
            <Button variant="ghost" onClick={() => setScreen("welcome")}>Back</Button>
          </div>
        </Card>
      )}

      {screen === "live" && (
        <div className="grid items-start gap-5 lg:grid-cols-[340px_1fr]">
          <Card className="lg:sticky lg:top-4">
            <div className="flex items-center gap-4">
              <Avatar />
              <div>
                <h1 className="text-lg font-semibold">Margaret Wilson</h1>
                <p className="text-sm capitalize text-muted">Resident, aged 82</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p><span className="font-semibold">Status:</span> Conversation not started yet</p>
              <p className="text-muted">Margaret&apos;s mood and behavioural state will appear here once the conversation engine is connected (Phases 2–3).</p>
            </div>
            <hr className="my-4 border-border" />
            <StatusIndicator status="idle" />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" type="button" disabled title="Voice arrives in Phase 4">Replay voice</Button>
              <Button variant="secondary" type="button" disabled title="Voice arrives in Phase 4">Stop voice</Button>
            </div>
            <p className="mt-2 text-xs text-muted">Voice controls arrive in Phase 4.</p>
          </Card>

          <Card className="p-0">
            <div className="max-h-[55vh] space-y-3 overflow-y-auto p-5" role="region" aria-label="Conversation transcript">
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <p className="font-medium">No messages yet</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                  The transcript will appear here. Dialogue with Margaret is not active in this Phase 1 build
                  (Phases 2–4) — nothing on this screen is a recorded or simulated conversation.
                </p>
              </div>
            </div>
            <form className="border-t border-border p-4" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="student-input" className="text-sm font-medium">Your message to Margaret</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input id="student-input" disabled placeholder="Messaging arrives in Phase 2…"
                  className="min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 py-2.5 text-[15px] disabled:opacity-60" />
                <Button type="button" disabled title="Voice input arrives in Phase 4"><span aria-hidden="true">🎙</span> Speak</Button>
                <Button type="submit" disabled>Send</Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted">{PHASE_NOTE}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="ghost" onClick={() => setScreen("escalated")}>Preview trainer escalation screen</Button>
                  <Button type="button" variant="secondary" onClick={() => setScreen("feedback")}>End session &amp; view feedback layout</Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}

      {screen === "escalated" && (
        <div className="mx-auto max-w-2xl">
          <h1 className="sr-only">Trainer escalation</h1>
          <Badge>Phase 1 layout preview</Badge>
          <div className="mt-3">
            <AlertPanel title="Simulation paused — trainer support">
              <p>The roleplay has stopped and Margaret will not continue this conversation.</p>
              <p><strong>Please contact your trainer now</strong> and step away from the simulation. Look after yourself first — you can return to training when you are ready.</p>
              <p className="text-sm text-muted">Safety detection itself arrives in Phase 5. This preview only shows the screen layout; no detection happened.</p>
            </AlertPanel>
          </div>
          <Button className="mt-5" onClick={() => setScreen("welcome")}>Return to welcome screen</Button>
        </div>
      )}

      {screen === "feedback" && (
        <div className="mx-auto max-w-4xl">
          <Badge>Feedback layout preview</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Your feedback report</h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink/85">
            This is the Phase 1 layout only. Scores and evidence will be generated from an actual transcript
            by the assessment engine in Phase 6 — no placeholder scores are shown.
          </p>
          <h2 className="mt-6 text-lg font-semibold">Assessment categories</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            <ScoreCard title="Communication" />
            <ScoreCard title="Consent" />
            <ScoreCard title="Dignity" />
          </div>
          <Card className="mt-4">
            <h2 className="font-semibold">Recommended practice</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">
              Personalised practice recommendations will appear here once assessment is implemented (Phase 6),
              based on evidence from your conversation.
            </p>
          </Card>
          <Button className="mt-5" onClick={() => setScreen("welcome")}>Return to welcome screen</Button>
        </div>
      )}
    </div>
  );
}
