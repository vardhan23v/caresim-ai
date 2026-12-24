import { MemorySaver } from "@langchain/langgraph";

// Checkpoint adapter. shortcut: MemorySaver keeps workflow checkpoints
// in-process (per-instance). Durable session state lives in lib/store.ts
// (Upstash Redis REST when configured) — the available Redis checkpointers
// require a TCP Redis client, unsuitable for serverless/Upstash-HTTP.
// To upgrade: swap getCheckpointer() for a Redis-backed saver; graph
// code and thread_id (= sessionId) stay unchanged.
let saver: MemorySaver | null = null;
export function getCheckpointer(): MemorySaver {
  saver ??= new MemorySaver();
  return saver;
}
