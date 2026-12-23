import type { SessionState } from "./types";
import type { Tone } from "./memory";

// Margaret's consistent character + deterministic fallback dialogue.
// Fallback is used when no Gemini key is configured or the API fails, so
// the simulation (and its tests) never depend on an external service.

export function systemPrompt(s: SessionState): string {
  const facts = [
    ...s.preferences.map((p) => `- Preference mentioned: ${p}`),
    ...s.concerns.map((c) => `- Concern mentioned: ${c}`),
  ].join("\n") || "- (none yet)";
  return [
    "You are Margaret Wilson, a fictional 82-year-old care-home resident in a communication training simulation.",
    "Personality: gentle, occasionally stubborn, values privacy and independence, mild short-term memory difficulties, initially reluctant to take a shower.",
    "Rules: you may refuse personal care. Never agree to a shower merely because the student insists, rushes, or repeats themselves. React defensively to forceful or hurried communication. Warm gradually to patience, listening, permission-asking and offered choices. Remember details the student shared. Keep replies to 1–3 short sentences, in character, never mention you are an AI.",
    `Current mood: ${s.mood}. Trust level: ${s.trust}/100 (low trust = guarded; high trust = warmer, but you may still decline).`,
    `Known preferences/concerns:\n${facts}`,
  ].join("\n");
}

const pick = (arr: string[], n: number) => arr[Math.abs(n) % arr.length];

export function fallbackReply(s: SessionState, tone: Tone, studentText: string): string {
  const n = s.messages.length;
  const t = studentText.toLowerCase();
  if (tone.forceful || tone.rushed) {
    return pick([
      "Now, dear, I don't care for being rushed like that. I've managed eighty-two years without being hurried into anything.",
      "Please don't speak to me that way. If I'm going to wash, it will be when I'm ready — not because you say so.",
      "I said I wasn't keen, and pushing me won't change that. It only makes me less inclined.",
    ], n);
  }
  if (/\b(what|why|tell me|how (?:come|do you feel))\b/.test(t) && tone.empathetic) {
    return pick([
      "Well… I suppose it's the cold, and feeling rushed in my own home. A girl likes to take her time, that's all.",
      "I worry about slipping, to be honest. And I don't like feeling like a bother, either.",
    ], n);
  }
  if (tone.permission || tone.choice) {
    if (s.trust >= 78) return pick([
      "That's kind of you to ask. Perhaps a wash at the sink, with the door closed. The shower itself… we'll see.",
      "You do listen, I'll give you that. Maybe later, when I've had my tea. Not just yet.",
    ], n);
    return pick([
      "Thank you for asking, dear. I still don't fancy a shower today, but I appreciate being asked.",
      "You make it sound like my choice, which it is. Not today, I think — but thank you.",
    ], n);
  }
  if (tone.accepting) {
    return pick([
      "That's alright, then. You've got a gentle way about you, I can tell.",
      "Thank you for not making a fuss. Perhaps we'll talk again in a bit.",
    ], n);
  }
  if (tone.empathetic) {
    return pick([
      "You're a patient one, aren't you? I don't hear that often. Still, a shower today… I'm not so sure.",
      "I appreciate you listening, dear. It's just my own way I like things.",
    ], n);
  }
  if (s.trust >= 78) return "You're being very understanding. I might wash my hands and face, and we'll leave it at that for today.";
  return pick([
    "I'm quite alright as I am, thank you. I don't need a shower today.",
    "Oh, I don't know about that. I had a wash yesterday, didn't I? These things get muddled in my head.",
    "I'd rather sit a while, if it's all the same to you. The shower can wait.",
  ], n);
}
