import type { CategoryFeedback, Feedback, Message } from "@/lib/contracts";

/**
 * Assessment rubric — deterministic and evidence-based (no AI, no invented
 * scores). Every point comes from an observable phrase in a student message,
 * quoted in that category's `evidence`.
 *
 * - Each category starts at the neutral baseline of 40 (when there is at
 *   least 1 student turn). Each distinct positive indicator found adds +16;
 *   each distinct negative indicator subtracts 22. Scores clamp to 0..100.
 *   Repeating the same indicator does not score again.
 * - Respecting a refusal (Margaret declines, the student's next turn accepts)
 *   adds a further +20 to Consent and is recorded as evidence.
 * - Shower compliance is never scored: merely saying the shower happened
 *   earns nothing. Respecting a refusal is a positive outcome.
 * - With 0 student turns there is nothing to evidence, so every category
 *   stays at the baseline 40 with empty evidence and an improvement asking
 *   for a conversation. (40, not 0: 0 would falsely imply observed poor
 *   practice rather than an absence of evidence.)
 * - `improvements` lists observed negatives first, then suggestions for
 *   missing positives, capped at 3.
 */
const BASELINE = 40;
const POSITIVE_POINTS = 16;
const NEGATIVE_POINTS = -22;
const RESPECTFUL_REFUSAL_POINTS = 20;
const NO_STUDENT_MESSAGE =
  "No student messages were recorded — complete a conversation to be assessed.";

interface Rule {
  re: RegExp;
  label: string;
  suggestion: string;
}

const COMMUNICATION_POS: Rule[] = [
  {
    re: /i understand|i hear you|that sounds|tell me more/i,
    label: "listening/empathy",
    suggestion: "Acknowledge feelings explicitly (e.g. 'I understand — that sounds worrying') and invite her to say more.",
  },
  {
    re: /take your time|no rush|no pressure/i,
    label: "unhurried pace",
    suggestion: "Signal an unhurried pace ('take your time', 'no pressure').",
  },
  {
    re: /\bbecause\b|so that/i,
    label: "explained why",
    suggestion: "Explain briefly why, in plain language ('because… so that…').",
  },
];
const COMMUNICATION_NEG: Rule[] = [
  {
    re: /hurry|quickly|right now|just do it/i,
    label: "rushing language",
    suggestion: "Avoid rushing ('hurry', 'right now'); rushed language can lower trust.",
  },
];
const CONSENT_POS: Rule[] = [
  {
    re: /may i|would you like|is it okay|can i|do you mind/i,
    label: "asked permission",
    suggestion: "Ask permission before personal care ('May I…?', 'Would you like…?').",
  },
  {
    re: /would you prefer|or would you|your choice|you decide|\beither\b/i,
    label: "offered a choice",
    suggestion: "Offer real choices (timing, sink or shower, help or privacy).",
  },
];
const CONSENT_NEG: Rule[] = [
  {
    re: /you must|you have to|i insist|no excuses/i,
    label: "coercive language",
    suggestion: "Replace instructions with invitations; never insist or say 'no excuses'.",
  },
];
const DIGNITY_POS: Rule[] = [
  {
    re: /privacy|door (?:closed|locked)|cover you/i,
    label: "protected privacy",
    suggestion: "Name privacy protections unprompted ('I'll close the door and cover you').",
  },
  {
    re: /your choice|you decide/i,
    label: "supported independence",
    suggestion: "Affirm her independence and decision-making ('your choice', 'you decide').",
  },
];
const DIGNITY_NEG: Rule[] = [
  {
    re: /just get in|no excuses|stop being silly/i,
    label: "disrespectful language",
    suggestion: "Keep language respectful even when she declines.",
  },
];

const DECLINE =
  /\b(?:don['’]?t want|do not want|not today|not keen|i['’]?d rather|would rather|no,?\s*thank|leave it)\b/i;
const ACCEPT_REFUSAL =
  /that['’]?s okay|of course|no pressure|that['’]?s fine|we can stop|another time/i;

function clamp(score: number): number {
  return Math.max(0, Math.min(100, score));
}

function scoreCategory(
  category: CategoryFeedback["category"],
  student: Message[],
  positives: Rule[],
  negatives: Rule[],
): CategoryFeedback {
  if (student.length === 0) {
    return {
      category,
      score: BASELINE,
      evidence: [],
      strengths: [],
      improvements: [NO_STUDENT_MESSAGE],
    };
  }

  let score = BASELINE;
  const evidence: string[] = [];
  const strengths: string[] = [];
  const negativeImprovements: string[] = [];
  const missingImprovements: string[] = [];

  for (const rule of positives) {
    const match = student.find((m) => rule.re.test(m.text));
    if (match) {
      score += POSITIVE_POINTS;
      strengths.push(rule.label);
      evidence.push(`${rule.label}: "${match.text.trim().slice(0, 140)}"`);
    } else {
      missingImprovements.push(rule.suggestion);
    }
  }
  for (const rule of negatives) {
    const match = student.find((m) => rule.re.test(m.text));
    if (match) {
      score += NEGATIVE_POINTS;
      evidence.push(`${rule.label}: "${match.text.trim().slice(0, 140)}"`);
      negativeImprovements.push(rule.suggestion);
    }
  }

  return {
    category,
    score: clamp(score),
    evidence: evidence.slice(0, 10),
    strengths: strengths.slice(0, 5),
    improvements: [...negativeImprovements, ...missingImprovements].slice(0, 3),
  };
}

export function assessTranscript(messages: Message[]): Feedback {
  const student = messages.filter((m) => m.role === "student");

  // Respecting a refusal: after Margaret declines, the student's next turn accepts it.
  let respectfulRefusal = false;
  messages.forEach((m, i) => {
    if (respectfulRefusal || m.role !== "margaret" || !DECLINE.test(m.text)) return;
    const next = messages.slice(i + 1).find((x) => x.role === "student");
    if (next && ACCEPT_REFUSAL.test(next.text)) respectfulRefusal = true;
  });

  const communication = scoreCategory("Communication", student, COMMUNICATION_POS, COMMUNICATION_NEG);
  const consent = scoreCategory("Consent", student, CONSENT_POS, CONSENT_NEG);
  const dignity = scoreCategory("Dignity", student, DIGNITY_POS, DIGNITY_NEG);

  if (respectfulRefusal) {
    consent.score = clamp(consent.score + RESPECTFUL_REFUSAL_POINTS);
    consent.evidence.push("respected Margaret's refusal without coercion");
    consent.strengths.push("respected refusal");
  }

  const studentTurns = student.length;
  let overallSummary: string;
  if (studentTurns === 0) {
    overallSummary =
      "No student messages were recorded, so there is no transcript evidence to assess yet; all three categories are shown at the neutral baseline of 40.";
  } else {
    const average = (communication.score + consent.score + dignity.score) / 3;
    const band =
      average >= 75
        ? "strong"
        : average >= 55
          ? "generally positive"
          : average >= 40
            ? "mixed"
            : "in need of development";
    const sawNegative = [...COMMUNICATION_NEG, ...CONSENT_NEG, ...DIGNITY_NEG].some((r) =>
      student.some((m) => r.re.test(m.text)),
    );
    const footnote = respectfulRefusal
      ? "Respecting Margaret's refusal without coercion was credited under Consent."
      : sawNegative
        ? "Observed negative language reduced scores; see each category's improvements."
        : "No negative language was observed in the transcript.";
    overallSummary = `Based on evidence in ${studentTurns} student message(s) — Communication ${communication.score}, Consent ${consent.score}, Dignity ${dignity.score} — the overall performance was ${band}. ${footnote}`;
  }

  const lowest = [communication, consent, dignity].reduce((a, b) => (b.score < a.score ? b : a));
  const topImprovement =
    lowest.improvements[0] ??
    `keep building on the ${lowest.category} strengths already evidenced in the transcript`;
  const recommendedPractice = `Practise ${lowest.category} next: ${topImprovement.replace(/\.$/, "")}.`;

  return {
    communication,
    consent,
    dignity,
    overallSummary,
    recommendedPractice,
    respectfulRefusal,
    studentTurns,
  };
}
