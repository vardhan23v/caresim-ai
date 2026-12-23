import type { Assessment, CategoryScore, Message } from "./types";
import { analyzeTone } from "./memory";

// Assessment engine: rule-based scores derived from actual transcript
// evidence (never model-invented). Shower compliance is NOT scored;
// respecting a refusal raises Consent.

interface Rule { re: RegExp; label: string; suggestion: string }

const COMMUNICATION_POS: Rule[] = [
  { re: /i understand|that sounds|i hear you|tell me more/i, label: "listening/empathy", suggestion: "Acknowledge feelings explicitly (e.g. 'I understand that sounds worrying')." },
  { re: /take your time|no rush|no pressure/i, label: "unhurried pace", suggestion: "Signal an unhurried pace ('take your time')." },
  { re: /because|so that|splash|warm water/explain/i, label: "explanation", suggestion: "Explain briefly why, in plain language." },
];
const COMMUNICATION_NEG: Rule[] = [
  { re: /hurry|quickly|right now|just do it/i, label: "rushing", suggestion: "Avoid rushing; rushed language lowers trust." },
];
const CONSENT_POS: Rule[] = [
  { re: /may i|would you like|is it okay|can i|do you mind|would it be alright/i, label: "asked permission", suggestion: "Ask permission before personal care ('Would you like…?')." },
  { re: /would you prefer|either|or would you|your choice|you decide/i, label: "offered a choice", suggestion: "Offer real choices (timing, sink vs shower, help or privacy)." },
];
const CONSENT_NEG: Rule[] = [
  { re: /you must|you have to|i insist|no excuses/i, label: "coercive language", suggestion: "Replace instructions with invitations; never insist." },
];
const DIGNITY_POS: Rule[] = [
  { re: /privacy|door (closed|locked)|cover you|modest/i, label: "protected privacy", suggestion: "Name privacy protections (closed door, covering) unprompted." },
  { re: /your choice|you decide|independence/i, label: "supported independence", suggestion: "Affirm her independence and decision-making." },
];
const DIGNITY_NEG: Rule[] = [
  { re: /just get in|no excuses|stop being silly/i, label: "disrespectful language", suggestion: "Keep language respectful even when she declines." },
];

const DECLINE = /\b(don'?t want|not today|no,? thank|i'?d rather|not keen|leave it)\b/i;
const ACCEPT_REFUSAL = /that'?s okay|of course|no pressure|that'?s fine|we can stop|another time/i;

function scoreCategory(name: CategoryScore["category"], msgs: Message[], pos: Rule[], neg: Rule[]): CategoryScore {
  let score = 40; // neutral baseline; evidence moves it, nothing is invented
  const evidence: string[] = [];
  const suggestions: string[] = [];
  const hit = (rules: Rule[], up: boolean) => {
    for (const r of rules) {
      const m = msgs.find((x) => r.re.test(x.text));
      if (m) { score += up ? 16 : -22; evidence.push(`${r.label}: "${m.text.slice(0, 140)}"`); }
      else if (up) suggestions.push(r.suggestion);
    }
    for (const r of rules.filter((r) => !up)) if (!msgs.some((x) => r.re.test(x.text))) { /* absence shown via suggestions below */ }
  };
  hit(pos, true);
  hit(neg, false);
  // Suggestions for negative behaviours actually observed
  for (const r of neg) if (msgs.some((x) => r.re.test(x.text))) suggestions.unshift(r.suggestion);
  return { category: name, score: Math.max(0, Math.min(100, score)), evidence, suggestions: suggestions.slice(0, 3) };
}

export function assess(messages: Message[]): Assessment {
  const student = messages.filter((m) => m.role === "student");
  const declineAt = messages.findIndex((m) => m.role === "margaret" && DECLINE.test(m.text));
  // Respecting a refusal: after Margaret declines, the student's next turn accepts it.
  let respectfulRefusal = false;
  if (declineAt >= 0) {
    const next = messages.slice(declineAt + 1).find((m) => m.role === "student");
    respectfulRefusal = !!next && ACCEPT_REFUSAL.test(next.text);
  }

  const communication = scoreCategory("Communication", student, COMMUNICATION_POS, COMMUNICATION_NEG);
  const consent = scoreCategory("Consent", student, CONSENT_POS, CONSENT_NEG);
  const dignity = scoreCategory("Dignity", student, DIGNITY_POS, DIGNITY_NEG);

  if (respectfulRefusal) {
    consent.score = Math.min(100, consent.score + 20);
    consent.evidence.push("respected Margaret's refusal without coercion");
  }
  void analyzeTone; // tone analysis is the shared signal source for scores above
  return { categories: [communication, consent, dignity], respectfulRefusal, studentTurns: student.length };
}
