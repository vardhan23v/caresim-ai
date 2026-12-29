import { z } from "zod";

// Single source of truth for shared types + validation schemas.
// Owned by the Lead Architect — specialist agents consume, never redefine.

export const BEHAVIOUR_STATES = ["hesitant", "defensive", "resistant", "comfortable", "cooperative"] as const;
export type BehaviourState = (typeof BEHAVIOUR_STATES)[number];

export const behaviourStateSchema = z.enum(BEHAVIOUR_STATES);

export type Role = "student" | "margaret";
export interface Message { role: Role; text: string; at: number }
export const messageSchema = z.object({
  role: z.enum(["student", "margaret"]),
  text: z.string().min(1).max(2000),
  at: z.number(),
});

export const SCENARIO_IDS = ["shower", "medication", "mealtime"] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];
export const scenarioIdSchema = z.enum(SCENARIO_IDS);

export const DIFFICULTIES = ["gentle", "standard", "guarded"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const difficultySchema = z.enum(DIFFICULTIES);

export const sessionCreateSchema = z.object({
  scenarioId: scenarioIdSchema.optional().default("shower"),
  difficulty: difficultySchema.optional().default("standard"),
});

export type SessionStatus = "active" | "escalated" | "ended";
export interface Session {
  scenarioId: ScenarioId;
  id: string;
  status: SessionStatus;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  behaviourState: BehaviourState;
  trust: number; // 0–100 internal behavioural signal
  conversationHistory: Message[];
  preferences: string[];
  concerns: string[];
}

// --- Chat API ---
export const chatRequestSchema = z.object({
  sessionId: z.string().uuid(),
  message: z.string().trim().min(1).max(1000),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

// Structured output Margaret (Gemini) must return, validated server-side.
export const margaretResponseSchema = z.object({
  dialogue: z.string().trim().min(1).max(1000),
  emotionalState: behaviourStateSchema,
  memoryUpdates: z.object({
    preferences: z.array(z.string().trim().min(1).max(300)).max(10),
    concerns: z.array(z.string().trim().min(1).max(300)).max(10),
  }),
});
export type MargaretResponse = z.infer<typeof margaretResponseSchema>;

export interface ChatResponse {
  dialogue: string | null;
  emotionalState: BehaviourState;
  memoryUpdates: { preferences: string[]; concerns: string[] };
  escalationRequired: boolean;
  escalationReason: string | null;
  behaviourState: BehaviourState;
  trust: number;
  /** Deterministic coach tip from tone analysis, or null. Additive field. */
  hint: string | null;
  usage?: { inputTokens: number; outputTokens: number };
}

// --- Feedback API ---
export const sessionRefSchema = z.object({ sessionId: z.string().uuid() });

export const categoryFeedbackSchema = z.object({
  category: z.enum(["Communication", "Consent", "Dignity"]),
  score: z.number().int().min(0).max(100),
  evidence: z.array(z.string()).max(10),
  strengths: z.array(z.string()).max(5),
  improvements: z.array(z.string()).max(5),
});
export type CategoryFeedback = z.infer<typeof categoryFeedbackSchema>;

export const feedbackSchema = z.object({
  communication: categoryFeedbackSchema,
  consent: categoryFeedbackSchema,
  dignity: categoryFeedbackSchema,
  overallSummary: z.string().min(1),
  recommendedPractice: z.string().min(1),
  respectfulRefusal: z.boolean(),
  studentTurns: z.number().int().min(0),
});
export type Feedback = z.infer<typeof feedbackSchema>;

// --- Voice UI states (shared frontend contract) ---
export type VoiceState =
  | "idle" | "requesting_permission" | "listening" | "processing"
  | "speaking" | "unavailable" | "network_error" | "permission_denied"
  | "error" | "completed";
