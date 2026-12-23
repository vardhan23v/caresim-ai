# CareSim AI – IMPLEMENTATION_PLAN.md (v1.0)

Deadline 28 Dec 2026 · Vercel · Gemini API · browser-native voice.
Follow AGENTS.md + DESIGN.md; implement incrementally; test every critical
feature; avoid unnecessary dependencies; protect credentials; fictional data
only; never claim completion without verification.

## Phases
1. **Foundation & UI** — Next.js, TS strict, Tailwind, deps, folders, reusable
   components, all five screens, responsive. Acceptance: starts, no TS/lint
   errors, screens render, navigation + responsive work, no fake controls.
   *No Gemini yet.*
2. **Gemini integration** — official SDK server-side, Margaret prompt, chat
   endpoint, structured output + Zod validation, errors/timeouts, retry states.
3. **Memory & behavioural intelligence** — server-controlled session memory:
   history, preferences, concerns, behavioural states (Hesitant, Defensive,
   Resistant, Comfortable, Cooperative); explicit state transitions; pressure
   never overrides consent.
4. **Voice interaction** — recognition + synthesis hooks, permission handling,
   listening/processing/speaking indicators, stop/replay, text fallback,
   unsupported-browser handling.
5. **Safety engine** — independent distress detection before generation;
   stops roleplay/voice, disables responses, trainer instructions, persistent
   escalation until explicit safe restart. Never claim clinical reliability.
6. **Assessment engine** — transcript-based Communication/Consent/Dignity
   evaluation with evidence, strengths, improvements, recommended practice;
   respecting refusal positive; coercion identified; empty transcripts safe.
7. **Testing & deployment** — unit/integration/Playwright tests, production
   build, env review, GitHub, Vercel, verify public URL (mic on HTTPS, Gemini
   in prod, session persistence, safety, feedback, no secrets), README,
   3-minute demo, one-page design note.

## Testing matrix (mandatory)
T01 friendly greeting · T02 forceful demand → defensive · T03 respectful →
gradual trust · T04 preference mentioned · T05 preference recalled ·
T06 student ends safely · T07 genuine distress → escalation ·
T08 ordinary frustration handled · T09 mic unavailable → text fallback ·
T10 Gemini failure → recoverable error · T11 respects refusal → positive
consent · T12 coercive language → improvement feedback.

## Git strategy (phase commits)
`feat: initialize CareSim foundation` · `feat: implement CareSim interface` ·
`feat: integrate Gemini conversation engine` · `feat: implement session memory`
· `feat: implement behavioural engine` · `feat: add browser voice interaction`
· `feat: add safety and trainer escalation` · `feat: implement feedback engine`
· `test: add integration and regression tests` · `docs: prepare submission documentation`.
Never commit secrets.

## Reporting (per phase)
Phase, summary, files created/modified, commands, test results, build/typecheck
results, known issues, remaining work, commit hash. Use PASS/FAIL/NOT TESTED.
Completion = all requirements + critical tests pass + production deployment
verified + repo + demo video + design note. If time is short: preserve safety,
voice, character/memory, adaptation, feedback before visual extras.
