import type { SessionState } from "./types";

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

function extract(t: string, res: RegExp[]): string[] {
  const out: string[] = [];
  for (const re of res) { const m = t.match(re); if (m) out.push(m[0].trim()); }
  return out;
}

export function moodFor(trust: number): string {
  if (trust < 30) return "guarded and defensive";
  if (trust < 55) return "wary, still reluctant about a shower";
  if (trust < 78) return "cautiously warming, still hesitant";
  return "settled and trusting, though she may still decline";
}

export function newSession(id: string): SessionState {
  const now = Date.now();
  return {
    id, messages: [], preferences: [], concerns: [],
    trust: 35, mood: moodFor(35), escalated: false, ended: false,
    createdAt: now, expiresAt: now + 2 * 60 * 60 * 1000,
  };
}

/** Mutates session behavioural state from one student turn. */
export function applyStudentTurn(s: SessionState, text: string): Tone {
  const tone = analyzeTone(text);
  let delta = 0;
  if (tone.empathetic) delta += 8;
  if (tone.permission) delta += 6;
  if (tone.choice) delta += 5;
  if (tone.accepting) delta += 5;
  if (tone.forceful) delta -= 14;
  if (tone.rushed) delta -= 8;
  s.trust = Math.max(0, Math.min(100, s.trust + delta));
  s.mood = moodFor(s.trust);

  const lower = (arr: string[]) => arr.map((x) => x.toLowerCase());
  for (const p of extract(text, [
    /\bi (?:really )?(?:like|love|prefer|enjoy) [^.!?]+/i,
    /\bmy (?:favourite|favorite) [^.!?]+/i,
    /\bi (?:don'?t like|hate|never liked) [^.!?]+/i,
  ])) if (!lower(s.preferences).includes(p.toLowerCase())) s.preferences.push(p);
  for (const c of extract(text, [
    /\b(?:worried|afraid|scared|concerned) (?:about|that|of) [^.!?]+/i,
    /\bi (?:don'?t want|never want) [^.!?]+/i,
  ])) if (!lower(s.concerns).includes(c.toLowerCase())) s.concerns.push(c);
  return tone;
}
