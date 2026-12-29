import { END, START, StateGraph } from "@langchain/langgraph";
import { GraphState, type ChatOutcome } from "./state";
import { pauseNode, routeAfterSafety, safetyNode } from "./nodes/safety";
import { applyTurnNode, persistErrorNode } from "./nodes/memory";
import { margaretNode, routeAfterMargaret } from "./nodes/margaret";
import { updateStateNode } from "./nodes/behaviour";
import { getCheckpointer } from "./services/checkpoint";

const graph = new StateGraph(GraphState)
  .addNode("safety", safetyNode)
  .addNode("pause", pauseNode)
  .addNode("applyTurn", applyTurnNode)
  .addNode("margaret", margaretNode)
  .addNode("updateState", updateStateNode)
  .addNode("persistError", persistErrorNode)
  .addEdge(START, "safety")
  .addConditionalEdges("safety", routeAfterSafety, {
    pause: "pause",
    persistError: "persistError",
    applyTurn: "applyTurn",
  })
  .addEdge("pause", END)
  .addEdge("applyTurn", "margaret")
  .addConditionalEdges("margaret", routeAfterMargaret, {
    updateState: "updateState",
    persistError: "persistError",
  })
  .addEdge("updateState", END)
  .addEdge("persistError", END)
  .compile({ checkpointer: getCheckpointer() });

// Per-session serialization: concurrent turns on one thread run in order,
// so a slow model call cannot race a second load/save and lose messages.
const locks = new Map<string, Promise<unknown>>();

export function runChatWorkflow(sessionId: string, studentMessage: string): Promise<ChatOutcome> {
  const tail = locks.get(sessionId) ?? Promise.resolve();
  const run = tail.then(async (): Promise<ChatOutcome> => {
    const final = await graph.invoke(
      { sessionId, studentMessage, escalate: false, escalationReason: null, error: null, hint: null },
      { configurable: { thread_id: sessionId } },
    );
    if (final.error === "not_found" || !final.session) return { kind: "not_found" };
    if (final.error === "ended") return { kind: "ended" };
    if (final.escalate) {
      return { kind: "escalated", session: final.session, reason: final.escalationReason ?? "Session paused by trainer escalation" };
    }
    if (final.error || !final.response) {
      return { kind: "error", message: final.error ?? "Gemini generation failed" };
    }
    return {
      kind: "response",
      session: final.session,
      response: final.response,
      hint: final.hint ?? null,
      usage: final.usage ?? { inputTokens: 0, outputTokens: 0 },
    };
  });
  const settled = run.catch(() => undefined);
  locks.set(sessionId, settled);
  void settled.then(() => { if (locks.get(sessionId) === settled) locks.delete(sessionId); });
  return run;
}
