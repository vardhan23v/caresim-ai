# CareSim AI

AI-powered elderly-care communication training simulator. Students practise
talking with **Margaret Wilson** (fictional, 82), a care-home resident who is
reluctant to shower. Assessment covers communication, consent and dignity —
never shower compliance.

## Stack
Next.js (App Router) · TypeScript strict · Tailwind CSS v4 · Gemini
(`@google/genai`, server-side) · Browser Web Speech APIs · Zod · Vitest · Playwright

## Engines (`src/lib/`)
- **Conversation** — `margaret.ts`: character prompt + deterministic fallback
  dialogue used when no Gemini key is configured or the API fails.
- **Memory** — `memory.ts`: session history, preferences/concerns, trust/mood
  derived from student tone (empathy/permission ↑, force/rushing ↓).
- **Safety** — `safety.ts`: deterministic rules independent of Gemini.
  High-confidence distress pauses the session permanently (no auto-resume);
  ambiguous phrases are flagged but do not interrupt. **Not a clinical tool.**
- **Assessment** — `assessment.ts`: rule-based scores quoted from transcript
  evidence; respecting a refusal raises Consent.

Sessions persist via Upstash Redis REST when `UPSTASH_REDIS_REST_URL/TOKEN`
are set (recommended on Vercel); otherwise an in-memory store is used
(single instance only). API keys stay server-side; inputs validated with Zod.

## Run
```bash
cp .env.example .env.local   # set GEMINI_API_KEY (optional; fallback works without)
npm install
npm run dev                  # http://localhost:3000
```

## Verify
```bash
npm test            # Vitest unit tests for the four engines + schemas
npm run lint       # tsc --noEmit (strict typecheck)
npm run build
npx playwright install chromium && npm run test:e2e
```

## Deploy
One GitHub repo → one Vercel project. Set `GEMINI_API_KEY`, `GEMINI_MODEL`,
and the Upstash variables above as production env vars. Test the live URL
(welcome → conversation → feedback, plus a distress phrase) after deploying.

## Limitations
See `DESIGN_NOTE.md`.
