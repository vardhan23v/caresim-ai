import { applyStudentTurn } from "@/lib/memory";
import { saveSession } from "@/lib/store";
import type { ChatGraphState } from "../state";

/** Apply deterministic tone/memory update for the student turn. */
export async function applyTurnNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  const session = state.session;
  if (!session) return { error: "not_found" };
  applyStudentTurn(session, state.studentMessage);
  session.conversationHistory.push({ role: "student", text: state.studentMessage, at: Date.now() });
  return { session };
}

/** Persist whatever safely exists (e.g. student turn + tone) after a model failure. */
export async function persistErrorNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  if (state.session && !state.error) return {};
  if (state.session) {
    state.session.updatedAt = Date.now();
    await saveSession(state.session);
  }
  return {};
}
