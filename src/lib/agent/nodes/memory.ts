import { applyStudentTurn, type Tone } from "@/lib/memory";
import { saveSession } from "@/lib/store";
import type { BehaviourState } from "@/lib/contracts";
import type { ChatGraphState } from "../state";

/** Deterministic post-turn coach tip. Null for neutral turns (no spam). */
export function coachHint(tone: Tone, previous: BehaviourState): string | null {
  if (tone.forceful || tone.rushed) {
    return "Margaret felt rushed. Try asking permission — “Would you like…?” — and offer a real choice.";
  }
  if (tone.accepting && (previous === "defensive" || previous === "resistant")) {
    return "Nicely handled — accepting her no builds trust.";
  }
  return null;
}

/** Apply deterministic tone/memory update for the student turn. */
export async function applyTurnNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  const session = state.session;
  if (!session) return { error: "not_found" };
  const previous = session.behaviourState;
  const tone = applyStudentTurn(session, state.studentMessage);
  session.conversationHistory.push({ role: "student", text: state.studentMessage, at: Date.now() });
  return { session, hint: coachHint(tone, previous) };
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
