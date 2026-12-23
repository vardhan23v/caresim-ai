# CareSim AI

AI-powered elderly-care communication training simulator. Students practise
talking with **Margaret Wilson** (fictional, 82), a care-home resident who is
reluctant to shower. Assessment (later phase) covers communication, consent
and dignity — never shower compliance.

**Current status: Phase 1 only** (see `IMPLEMENTATION_PLAN.md`). Foundation
and UI screens are implemented with honest placeholder states. Gemini
conversation, memory/behaviour, voice, the safety engine and assessment are
**not yet implemented** and are labelled as future phases in the UI.

## Stack (Phase 1)
Next.js (App Router) · TypeScript strict · Tailwind CSS v4 · Playwright (browser checks)

Planned later phases add: Gemini via `@google/genai`, Zod validation, Vitest,
browser Web Speech APIs.

## Run
```bash
npm install
npm run dev        # http://localhost:3000
```

## Verify (Phase 1)
```bash
npm run lint       # tsc --noEmit (strict typecheck)
npm run build      # production build
npx playwright install chromium && npm run test:e2e
```

## Project documents
- `AGENTS.md` — project rules/architecture
- `DESIGN.md` — visual/UX requirements
- `IMPLEMENTATION_PLAN.md` — phase plan, testing matrix, git strategy

## Layout
- `src/app/` — App Router pages/layout/global styles
- `src/components/ui.tsx` — reusable primitives (Button, Card, Badge, Avatar,
  MessageBubble, StatusIndicator, AlertPanel, ScoreCard layout)

Later phases will add `src/lib/` engines (AI, memory/safety, assessment),
`src/hooks/voice/`, API route handlers and tests, per the plan.
