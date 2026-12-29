import { Annotation } from "@langchain/langgraph";
import type { MargaretResponse, Session } from "@/lib/contracts";

// Typed LangGraph state. One invocation = one student turn for one session
// (thread_id = sessionId). Session object is loaded/saved via the existing
// store adapter; the graph never invents conversation state.
export const GraphState = Annotation.Root({
  sessionId: Annotation<string>,
  studentMessage: Annotation<string>,
  session: Annotation<Session | undefined>,
  escalate: Annotation<boolean>,
  escalationReason: Annotation<string | null>,
  response: Annotation<MargaretResponse | undefined>,
  hint: Annotation<string | null>,
  usage: Annotation<{ inputTokens: number; outputTokens: number } | undefined>,
  error: Annotation<string | null>,
});

export interface ChatGraphState {
  sessionId: string;
  studentMessage: string;
  session: Session | undefined;
  escalate: boolean;
  escalationReason: string | null;
  response: MargaretResponse | undefined;
  hint: string | null;
  usage: { inputTokens: number; outputTokens: number } | undefined;
  error: string | null;
}

export type ChatOutcome =
  | { kind: "not_found" }
  | { kind: "ended" }
  | { kind: "escalated"; session: Session; reason: string }
  | { kind: "error"; message: string }
  | { kind: "response"; session: Session; response: MargaretResponse; hint: string | null; usage: { inputTokens: number; outputTokens: number } };
