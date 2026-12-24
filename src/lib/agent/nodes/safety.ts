import { loadSession, saveSession } from "@/lib/store";
import { assessSafety } from "@/lib/safety";
import type { ChatGraphState } from "../state";

// SAFETY FIRST. Runs before any model generation, independent of the LLM.
// Distress (or an already-escalated session) routes to pause -> END:
// no Gemini call, no resume, speech cancelled by the route/client on receipt.
export async function safetyNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  const session = await loadSession(state.sessionId);
  if (!session) return { error: "not_found" };
  if (session.status === "ended") return { session, error: "ended" };

  const safety = assessSafety(state.studentMessage);
  const distress = safety.level === "distress";
  if (session.status === "escalated" || distress) {
    return {
      session,
      escalate: true,
      escalationReason: safety.reasons[0] ?? "Session paused by trainer escalation",
    };
  }
  return { session, escalate: false, escalationReason: null, error: null };
}

export function routeAfterSafety(state: ChatGraphState): "pause" | "persistError" | "applyTurn" {
  if (state.escalate) return "pause";
  if (state.error) return "persistError";
  return "applyTurn";
}

/** Terminal pause: persist escalated status. Idempotent. */
export async function pauseNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  if (state.session) {
    state.session.status = "escalated";
    state.session.updatedAt = Date.now();
    await saveSession(state.session);
  }
  return {};
}
