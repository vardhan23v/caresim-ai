import { margaretResponseSchema } from "@/lib/contracts";
import { invokeMargaret } from "../services/model";
import type { ChatGraphState } from "../state";

// Margaret dialogue node. Model failures become graph state (error), never
// fabricated dialogue; the route maps error -> recoverable 503.
export async function margaretNode(state: ChatGraphState): Promise<Partial<ChatGraphState>> {
  if (!state.session) return { error: "not_found" };
  try {
    const { response, usage } = await invokeMargaret(state.session);
    // Validate again at the graph boundary (defense if the service is mocked/swapped).
    return { response: margaretResponseSchema.parse(response), usage, error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gemini generation failed" };
  }
}

export function routeAfterMargaret(state: ChatGraphState): "updateState" | "persistError" {
  return state.response && !state.error ? "updateState" : "persistError";
}
