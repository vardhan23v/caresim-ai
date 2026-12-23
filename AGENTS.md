# CareSim AI – AGENTS.md

Project: CareSim AI v1.0 — AI-powered elderly-care communication training
simulator. Primary character: Margaret Wilson, fictional resident aged 82.

See DESIGN.md for visual/UX requirements. Key non-negotiables:

- Next.js (App Router) + TypeScript strict + Tailwind, single app, no Express.
- Gemini via `@google/genai` (server-side only); Web Speech APIs in browser
  with text fallback.
- Four logically separate engines: Conversation, Memory, Safety (deterministic,
  not Gemini-only), Assessment (evidence-based; shower compliance is not scored).
- Margaret may refuse personal care; respecting refusal is a positive outcome.
- Safety escalation stops roleplay/speech and never auto-resumes.
- Validate all inputs/outputs with Zod; rate-limit APIs; no client-trusted
  session data; fictional data only.
- Verify with tests/lint/typecheck; never claim unperformed work is done.
