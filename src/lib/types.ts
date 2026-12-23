export type Role = "student" | "margaret";
export interface Message { role: Role; text: string; at: number }

export interface SessionState {
  id: string;
  messages: Message[];
  preferences: string[];
  concerns: string[];
  trust: number; // 0–100, behavioural state driven by tone analysis
  mood: string;
  escalated: boolean;
  ended: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface CategoryScore {
  category: "Communication" | "Consent" | "Dignity";
  score: number; // 0–100, rule-derived from transcript evidence
  evidence: string[];
  suggestions: string[];
}

export interface Assessment {
  categories: CategoryScore[];
  respectfulRefusal: boolean;
  studentTurns: number;
}
