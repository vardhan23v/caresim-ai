# CareSim AI — Design Note

**Overview.** CareSim AI is a training simulator (not a clinical tool) where
students practise talking with Margaret Wilson, a fictional 82-year-old
resident who does not want a shower. Success is communication, consent and
dignity — never compliance. Respecting Margaret's refusal is a pass.

**Architecture.** One Next.js app (App Router): React client + Route
Handlers. Lead-owned shared contracts (`src/lib/contracts`) are the single
source of truth for Session, Chat and Feedback schemas, validated with Zod
on every boundary. Engines in `src/lib/`: `ai` (server-only Gemini client),
`prompts`, `memory`, `safety`, `assessment`; voice hooks in
`src/hooks/voice/`; sessions in `store.ts` (Upstash Redis REST when
configured, in-memory otherwise — flagged single-instance shortcut).

**AI & voice.** Gemini (`@google/genai`, env-configured model, default
`gemini-2.5-flash`) returns structured JSON `{dialogue, emotionalState,
memoryUpdates}` — Zod-validated, 25s timeout, usage logged. Invalid/missing
model output is a recoverable 503 with **no fabricated reply**. Behavioural
state (hesitant/defensive/resistant/comfortable/cooperative) is derived
server-side from tone-linked trust, so adaptation is consistent regardless
of model wording; the prompt injects stored preferences/concerns. Voice is
browser-native (SpeechRecognition/SpeechSynthesis, en-GB) with replay,
interruption, accurate state indicators and full text fallback.

**Memory & safety.** Memory holds history, preferences and concerns extracted
only from what was actually said (deduplicated; model-proposed updates are
validated and merged). Safety is deterministic regex rules independent of
Gemini, checked **before** generation: high-confidence first-person
distress permanently escalates the session (speech cancelled, no Margaret
responses, no auto-resume, trainer instructions shown); ambiguous phrases
are flagged only, limiting false positives from ordinary frustration. It is
explicitly not clinically reliable — trainers remain responsible.

**Assessment.** Rule-based rubric over the transcript: baseline 40, +16 per
distinct positive indicator, −22 per negative (rushing/coercion/disrespect),
clamped 0–100, every point backed by a quoted evidence line. Respecting a
decline adds Consent credit. Scores cannot be hallucinated; the cost is
English phrase-list coverage.

**Limitations.** Keyword-based safety and assessment; English only; voice
quality browser-dependent (Chrome reference); in-memory rate limits/store
unless Redis configured; live model availability/pricing must be confirmed
in Google AI Studio (the default model's pricing section was absent from
the public pricing page at time of writing).

**Cost per session (estimate).** Browser voice free; feedback $0 (rules).
Gemini: ≈1.4k input + ≈120 output tokens/turn ≈ 14k/1.2k per 10-turn
session → ≈$0.002 at Flash-Lite paid rates ($0.10/$0.40 per 1M) or ≈$0.007
at legacy 2.5 Flash rates ($0.30/$2.50); $0 on the free tier within limits.

**Next steps.** Redis-backed sessions/rate limits; trainer escalation
dashboard; human-reviewed assessment rubric with wider phrasing coverage;
multilingual support; screen-reader audit; cohort analytics.
