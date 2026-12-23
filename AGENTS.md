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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
