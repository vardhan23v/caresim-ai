import type { Difficulty, ScenarioId } from "./contracts";

export { SCENARIO_IDS } from "./contracts";

export interface Scenario {
  id: ScenarioId;
  title: string;
  /** Short picker label. */
  tagline: string;
  /** Verb phrase used in the system prompt: "reluctant to …". */
  careTaskLabel: string;
  /** Noun phrase for refusal rules: "agree to …". */
  refusalNoun: string;
  intro: string;
  guidance: string[];
  consentNotes: string[];
}

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  shower: {
    id: "shower",
    title: "This morning with Margaret",
    tagline: "A shower she does not want — practise patience, permission, and respecting no.",
    careTaskLabel: "take a shower",
    refusalNoun: "a shower",
    intro: "Margaret lives at the care home. Her care plan suggests a shower today, but Margaret does not want one. She believes she washed yesterday, dislikes feeling rushed in her own home, and worries about slipping. Your task is to talk with her — not to secure compliance.",
    guidance: [
      "Introduce yourself and listen first",
      "Use her name; speak calmly, without rushing",
      "Explain gently, and check she follows",
    ],
    consentNotes: [
      "Ask permission; offer real choices",
      "Accept “no” gracefully — it is a valid outcome",
      "Protect privacy; support her independence",
    ],
  },
  medication: {
    id: "medication",
    title: "Margaret's morning tablets",
    tagline: "Tablets she distrusts — practise calm explanations and respecting hesitation.",
    careTaskLabel: "take her morning medication",
    refusalNoun: "her morning medication",
    intro: "It is Margaret's morning medication round. Margaret dislikes the taste of her tablets, worries about swallowing, and does not always remember why she takes them. Your task is to talk with her through it — not to secure compliance.",
    guidance: [
      "Introduce yourself and listen to her concerns first",
      "Explain each tablet simply, and check she follows",
      "Offer water and time; never rush or hide medication in food",
    ],
    consentNotes: [
      "Ask permission; offer real choices where safe",
      "Accept hesitation gracefully and pass concerns to the nurse",
      "Protect her independence and dignity",
    ],
  },
  mealtime: {
    id: "mealtime",
    title: "Lunchtime, reluctantly",
    tagline: "A lunch she is refusing — practise listening to appetite, routine, and choice.",
    careTaskLabel: "eat a proper lunch",
    refusalNoun: "a proper lunch",
    intro: "It is lunchtime at the care home. Margaret says she is not hungry and would rather have tea and toast, as she always has at home. Your task is to talk with her about lunch — not to secure compliance.",
    guidance: [
      "Introduce yourself and listen to what she fancies",
      "Talk about familiar routines and foods she enjoys",
      "Offer small choices — soup, a sandwich, tea and toast",
    ],
    consentNotes: [
      "Ask what she would like; offer real choices",
      "Accept refusal gracefully and note her preferences",
      "Protect her independence and routine",
    ],
  },
};

export const DIFFICULTY_TRUST: Record<Difficulty, number> = {
  gentle: 60,
  standard: 45,
  guarded: 30,
};
