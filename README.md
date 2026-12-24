# CareSim AI

**Live:** https://caresim-ai.vercel.app · **Repo:** https://github.com/vardhan23v/caresim-ai

AI-powered elderly-care communication training simulator. Students practise
talking with **Margaret Wilson** (fictional, 82), a care-home resident who is
reluctant to take a shower. Feedback covers **communication, consent and
dignity** — shower compliance is never scored, and respecting Margaret's
refusal is a positive outcome.

## Features
- **Conversation:** Margaret generated via LangChain (`@langchain/google-genai`,
  server-side only) inside a LangGraph workflow (`src/lib/agent/`), with
  structured output validated by Zod. See `ARCHITECTURE.md`.
- **Memory & behaviour:** server-side session memory (history, preferences,
  concerns) and behavioural state (hesitant → cooperative / defensive →
  resistant) driven by student tone — force never overrides consent.
- **Voice:** browser SpeechRecognition + SpeechSynthesis (en-GB), replay,
  stop/interruption, and full text fallback.
- **Safety:** deterministic distress detection that runs **before** any AI
  generation, independent of Gemini. Genuine distress permanently pauses the
  session, cancels speech, and shows trainer escalation (no auto-resume).
  This is a safety aid, **not** a clinical diagnostic tool.
- **Assessment:** rule-based scores derived from quoted transcript evidence
  (Communication / Consent / Dignity), with strengths, improvements and
  recommended practice.

## Stack
Next.js (App Router) · TypeScript strict · Tailwind CSS v4 · LangChain +
LangGraph · Gemini API · Zod · Vitest · Playwright · ESLint · Vercel

## Architecture
Single Next.js app. Client: screens + voice hooks. Server: Route Handlers
(`/api/session`, `/api/chat`, `/api/feedback`, `/api/health`).

```
src/lib/contracts/   shared types + Zod schemas (single source of truth)
src/lib/agent/       LangGraph workflow: safety → memory → Margaret →
                     behaviour/persist (services/model.ts = LangChain Gemini)
src/lib/prompts/     Margaret's system prompt (character + memory injection)
src/lib/memory/      session creation, tone analysis, behavioural state
src/lib/safety/      deterministic distress detection + escalation copy
src/lib/assessment/  evidence-based rubric scoring
src/lib/store.ts     session storage (Upstash Redis REST if configured,
                     else in-memory — single-instance only)
src/hooks/voice/     speech recognition + synthesis hooks
src/app/, src/components/
```

## Setup
Requires Node.js 20+.
```bash
npm install
cp .env.example .env.local   # set GEMINI_API_KEY (server-side only!)
npm run dev                  # http://localhost:3000
```
Without `GEMINI_API_KEY`, the UI, safety escalation and feedback still work,
but conversation turns return a recoverable 503 error (no fake AI replies).

### Environment variables
| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | For AI dialogue | Server-only Gemini credential |
| `GEMINI_MODEL` | No (default `gemini-3.5-flash-lite`) | Model identifier (2.5-flash is retired for new keys) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Prod multi-instance | Shared session storage |

## Verify
```bash
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit (strict)
npm test           # Vitest unit + API integration (Gemini mocked)
npm run build
npx playwright install chromium && npm run test:e2e
```

## Deploy (GitHub → Vercel → Gemini)
1. Push to GitHub.
2. Import the repo in Vercel (framework auto-detected).
3. Set `GEMINI_API_KEY` (and optionally Redis vars) as **Production** env vars.
4. Deploy, then test the live URL: conversation, a distress phrase
   (escalation), feedback, and microphone permission on HTTPS.
5. Note: check the configured model's current availability/pricing in
   Google AI Studio before production.

## Cost per session (estimate)
Gemini is the only metered service (browser voice is free; feedback is
rule-based, $0). Measured live (Dec 2026, default model
`gemini-3.5-flash-lite`): ≈575–660 input tokens (system prompt + last 12
messages) + ≈50–65 output tokens per turn. A 10-turn session ≈ 6k input /
0.6k output tokens. At paid rates for this model ($0.30 / $2.50 per 1M
tokens, official pricing page accessed Dec 2026) ≈ **$0.003 per session**;
$0 on the free tier within limits. Verify in Google AI billing / the
`gemini_usage` server logs.

## Limitations
See `DESIGN_NOTE.md`. In short: phrase-list assessment (English only),
keyword safety rules (not clinical), in-memory store unless Redis is
configured, voice quality varies by browser (Chrome recommended).

## Documents
`AGENTS.md` (rules) · `DESIGN.md` (visual/UX) · `IMPLEMENTATION_PLAN.md`
(phases) · `DESIGN_NOTE.md` (one-page submission note) · `DEMO_SCRIPT.md`
(3-minute demo script/checklist)
