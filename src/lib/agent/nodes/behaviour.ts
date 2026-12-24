import { mergeMemoryUpdates } from "@/lib/memory";
import { saveSession } from "@/lib/store";
import type { ChatGraphState } from "../state";

/**
 * Behavioural update + persist: merge validated memory updates, append
 * Margaret's dialogue. Server-derived behaviourState (tone/trust from the
 * memory engine) stays authoritative — model emotionalState is display-only.
 * Consent invariant: nothing here can raise trust for shower compliance;
 * trust moves only via tone analysis in the memory node.
 */
export async function updateStateNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  const session = state.session;
  if (!session || !state.response) return { error: state.error ?? "missing_response" };
  mergeMemoryUpdates(session, state.response.memoryUpdates);
  session.conversationHistory.push({ role: "margaret", text: state.response.dialogue, at: Date.now() });
  session.updatedAt = Date.now();
  await saveSession(session);
  return { session };
}
