# CareSim AI — Design Note (one page)

**Purpose.** A training simulation, not a clinical tool. The student practises
communicating with Margaret Wilson, 82, who does not want a shower. Success is
measured on communication, consent and dignity; Margaret's refusal, respected
well, is a pass — compliance is never scored.

**Design choices.**
- One Next.js app: UI + Route Handlers. Four separate, testable engines
  (Conversation, Memory, Safety, Assessment) in `src/lib/`.
- Safety is deterministic regex rules, deliberately independent of Gemini:
  high-confidence distress pauses permanently and cancels speech; ambiguous
  phrases are flagged only. This trades coverage for predictability and low
  false positives from roleplay frustration.
- Assessment is rule-based over the transcript with quoted evidence, so scores
  are auditable and cannot be hallucinated by a model. The cost is nuance:
  phrasing outside the phrase lists earns no credit.
- Margaret's trust/mood are computed from student tone, not model mood, so
  behaviour stays consistent across dialogue providers. Gemini generates
  wording within that state; a deterministic fallback (same rules) runs when
  no API key is set or the API fails, keeping demos/tests independent of the
  network.
- Voice uses Web Speech APIs with full text fallback; voice is an enhancement,
  never a blocker. Visuals follow DESIGN.md tokens (ivory/sage/teal/navy);
  the muted token text colour is darkened slightly (#5F6F68) for AA contrast.

**Limitations.**
- Safety detection is a narrow safety aid, not clinically reliable; trainers
  remain responsible for student welfare.
- In-memory session store/rate-limit are single-instance; set Upstash Redis
  env vars for multi-instance Vercel deployments.
- Assessment phrase lists are English-only and keyword-based.
- Speech-recognition quality varies by browser; Chrome is the reference.

**Cost per session.** Dominated by Gemini tokens: roughly a few hundred tokens
per turn (system prompt + last 12 turns + short reply). Exact cost depends on
the configured model's published per-token pricing and session length —
measure in Google AI billing rather than trusting any fixed figure here.
Everything else (hosting aside) is free-tier friendly; without a Gemini key
the fallback costs nothing.

**Future improvements.** Redis-backed rate limits by student cohort; trainer
dashboard for escalations; richer assessment (human-reviewed rubrics);
multilingual phrase lists; recorded-session review for assessors; accessibility
audit with screen-reader testing.
