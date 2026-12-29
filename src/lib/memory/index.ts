import type { BehaviourState, Difficulty, ScenarioId, Session } from "@/lib/contracts";
import { DIFFICULTY_TRUST } from "@/lib/scenarios";

// Memory + tone engine (deterministic, independent of the LLM).
// Tracks trust/behavioural state from how the student communicates so
// Margaret adapts consistently even if the dialogue model changes.

export interface Tone {
  forceful: boolean;
  rushed: boolean;
  empathetic: boolean;
  permission: boolean;
  choice: boolean;
  accepting: boolean;
}

const has = (t: string, ...words: string[]) => words.some((w) => t.includes(w));

export function analyzeTone(raw: string): Tone {
  const t = raw.toLowerCase();
  return {
    forceful: has(t, "you must", "you have to", "just do it", "i insist", "no excuses", "get in the shower", "hurry up"),
    rushed: has(t, "hurry", "quickly", "right now", "come on, ", "be quick"),
    empathetic: has(t, "i understand", "that sounds", "i hear you", "tell me more", "take your time", "no pressure"),
    permission: has(t, "may i", "would you like", "is it okay", "can i", "do you mind", "would it be alright"),
    choice: has(t, "would you prefer", "either", "or would you", "your choice", "you decide"),
    accepting: has(t, "that's okay", "of course", "no pressure", "i understand", "that's fine", "we can stop"),
  };
}

export function deriveBehaviourState(trust: number): BehaviourState {
  if (trust < 25) return "resistant";
  if (trust < 40) return "defensive";
  if (trust < 60) return "hesitant";
  if (trust < 80) return "comfortable";
  return "cooperative";
}

export function createSession(
  id: string,
  scenarioId: ScenarioId = "shower",
  difficulty: Difficulty = "standard",
): Session {
  const now = Date.now();
  const trust = DIFFICULTY_TRUST[difficulty];
  return {
    id,
    scenarioId,
    status: "active",
    trust,
    behaviourState: deriveBehaviourState(trust),
    conversationHistory: [],
    preferences: [],
    concerns: [],
    createdAt: now,
    updatedAt: now,
    expiresAt: now + 2 * 60 * 60 * 1000,
  };
}

function extract(t: string, res: RegExp[]): string[] {
  const out: string[] = [];
  for (const re of res) { const m = t.match(re); if (m) out.push(m[0].trim()); }
  return out;
}

function pushDeduped(list: string[], value: string): void {
  if (!list.some((x) => x.toLowerCase() === value.toLowerCase())) list.push(value);
}

/** Mutates session behavioural state from one student turn. */
export function applyStudentTurn(session: Session, text: string): Tone {
  const tone = analyzeTone(text);
  let delta = 0;
  if (tone.empathetic) delta += 8;
  if (tone.permission) delta += 6;
  if (tone.choice) delta += 5;
  if (tone.accepting) delta += 5;
  if (tone.forceful) delta -= 14;
  if (tone.rushed) delta -= 8;
  session.trust = Math.max(0, Math.min(100, session.trust + delta));
  session.behaviourState = deriveBehaviourState(session.trust);

  for (const p of extract(text, [
    /\bi (?:really )?(?:like|love|prefer|enjoy) [^.!?]+/i,
    /\bmy (?:favourite|favorite) [^.!?]+/i,
    /\bi (?:don'?t like|hate|never liked) [^.!?]+/i,
  ])) pushDeduped(session.preferences, p);
  for (const c of extract(text, [
    /\b(?:worried|afraid|scared|concerned) (?:about|that|of) [^.!?]+/i,
    /\bi (?:don'?t want|never want) [^.!?]+/i,
  ])) pushDeduped(session.concerns, c);
  session.updatedAt = Date.now();
  return tone;
}

/** Append model-proposed updates (deduped, capped); behaviourState unchanged. */
export function mergeMemoryUpdates(
  session: Session,
  updates: { preferences: string[]; concerns: string[] },
): void {
  for (const p of updates.preferences) {
    const v = p.trim();
    if (v && session.preferences.length < 20) pushDeduped(session.preferences, v);
  }
  for (const c of updates.concerns) {
    const v = c.trim();
    if (v && session.concerns.length < 20) pushDeduped(session.concerns, v);
  }
  session.updatedAt = Date.now();
}
