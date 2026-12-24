# CareSim AI — Architecture

## Before (main)
```
Browser (Next.js page, voice hooks)
  └─ POST /api/chat ──► safety (deterministic) ──► memory/tone ──► Gemini
       (@google/genai, plain JSON prompt + Zod parse) ──► store (Upstash
       REST or in-memory) ──► ChatResponse
/api/session, /api/feedback (deterministic rubric), /api/health
```

## After (feature/langgraph-agent-architecture)
```
Browser (unchanged frontend + contracts)
  └─ POST /api/chat ──► LangGraph workflow (thread_id = sessionId)
        safety_node ──distress──► pause_node ──► END (escalated, no LLM)
             │
             └─safe─► load_context ─► apply_turn (tone/memory)
                      ─► margaret_node (LangChain ChatGoogleGenerativeAI,
                         withStructuredOutput + Zod, 25s timeout)
                      ─► update_node (merge memory, append dialogue)
                      ─► persist_node (existing store adapter) ──► END
                      (model failure ─► error state ─► persist ──► END,
                       route returns recoverable 503 — nothing fabricated)
```

## Decisions
- **LangChain** (`@langchain/google-genai` ChatGoogleGenerativeAI) only in
  `src/lib/agent/services/model.ts`, server-side. Structured output via
  `withStructuredOutput(margaretResponseSchema, { includeRaw: true })` for
  token usage. Prompt built by existing `lib/prompts/margaret.ts`.
- **LangGraph** `StateGraph` with typed `Annotation` state; conditional
  edge after safety; per-session execution lock prevents concurrent
  duplicate executions racing on one thread.
- **Checkpointing:** LangGraph `MemorySaver` keyed by `thread_id=sessionId`
  for in-instance workflow state. Durable session state remains the existing
  store adapter (Upstash Redis REST when configured, else in-memory):
  the available Redis checkpointers need a TCP Redis client, which is
  unsuitable for serverless/Upstash-HTTP — documented limitation, adapter
  boundary kept in `services/checkpoint.ts` + `lib/store.ts`.
- **Safety first, always:** safety node runs before any model call; distress
  routes to pause+END. No graph path bypasses it.
- **Assessment unchanged:** deterministic rubric in `lib/assessment`;
  the LLM never invents scores.
- **API contracts unchanged:** same request/response shapes, status codes
  (400/404/410/429/503), frontend untouched.

## Modules
```
src/lib/agent/state.ts        graph state annotation + outcome types
src/lib/agent/graph.ts        StateGraph compile + runChatWorkflow()
src/lib/agent/nodes/safety.ts deterministic check + pause routing
src/lib/agent/nodes/memory.ts load session, apply tone/memory turn
src/lib/agent/nodes/margaret.ts model node (error -> state, not throw-past-graph)
src/lib/agent/nodes/behaviour.ts merge updates, append dialogue, persist
src/lib/agent/services/model.ts LangChain Gemini factory + structured invoke
src/lib/agent/services/checkpoint.ts MemorySaver singleton (+ adapter notes)
src/lib/prompts/margaret.ts   (existing, reused)
src/lib/contracts/            (existing, unchanged)
```

## Env vars
`GEMINI_API_KEY` (server-only, required for dialogue), `GEMINI_MODEL`
(default `gemini-3.5-flash-lite`), optional `UPSTASH_REDIS_REST_URL/TOKEN`.
No new required variables; local dev works with the in-memory fallback.

## Testing
`tests/graph.test.ts` (state transitions, safety-before-model, isolation,
validation failure, concurrency), existing engine/integration suites
(model service mocked — no real key needed), Playwright E2E unchanged.

## Verification (this branch)
- Live local run: real LangChain/Gemini turn returned structured dialogue
  with usage (587 in / 55 out tokens); distress phrase escalated with no
  model call. Safety-before-model is also asserted in `tests/graph.test.ts`
  (mock call count = 0 on the distress path).
- Preview deployment of this branch is verified separately (see PR).
