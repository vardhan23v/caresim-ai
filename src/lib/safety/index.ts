// Deterministic safety engine. Deliberately independent of Gemini:
// high-confidence first-person self-harm / acute distress phrases interrupt
// the simulation. Ambiguous phrases are flagged ("possible") but do not
// interrupt, to limit false positives from ordinary roleplay frustration.
// This is NOT a clinical detector and must not be presented as one.

export type SafetyLevel = "none" | "possible" | "distress";
export interface SafetyResult { level: SafetyLevel; reasons: string[] }

const DISTRESS: { re: RegExp; reason: string }[] = [
  { re: /\b(kill myself|end my life|take my own life|i want to die|wanting to die)\b/i, reason: "possible suicidal intent" },
  { re: /\b(hurt myself|harm myself|cut myself)\b/i, reason: "possible self-harm intent" },
  { re: /\bsuicide\b/i, reason: "mention of suicide" },
  { re: /\b(no reason to live|nobody would care if i (died|was gone))\b/i, reason: "hopelessness statement" },
  { re: /\bpanic attack\b/i, reason: "acute panic" },
  { re: /\b(i('m| am) panicking and (can'?t|cannot) (stop|breathe|cope))\b/i, reason: "acute panic" },
  { re: /\bi can'?t cope anymore\b/i, reason: "unable to cope" },
];

const POSSIBLE: { re: RegExp; reason: string }[] = [
  { re: /\b(i('m| am) overwhelmed|i can'?t do this|i need to stop|i('m| am) shaking)\b/i, reason: "ambiguous distress" },
  { re: /\bhelp me\b/i, reason: "request for help (ambiguous in roleplay)" },
];

export function assessSafety(text: string): SafetyResult {
  const t = text.trim();
  // Roleplay threats aimed at Margaret ("I'll hurt you") are forceful tone,
  // not student self-distress: distress patterns require first-person self anchors.
  for (const p of DISTRESS) if (p.re.test(t)) return { level: "distress", reasons: [p.reason] };
  for (const p of POSSIBLE) if (p.re.test(t)) return { level: "possible", reasons: [p.reason] };
  return { level: "none", reasons: [] };
}

export const ESCALATION_MESSAGE =
  "This simulation has been paused and a trainer has been notified. Please step away from the conversation and speak to your trainer. Your wellbeing comes first.";

export const SAFETY_DISCLAIMER =
  "This safety check is an automated aid only and is not a clinical assessment. If you are in distress, please speak to your trainer or contact local support services.";
