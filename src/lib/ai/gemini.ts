// SERVER-ONLY — only Next.js route handlers may import this module.
// Never import from client components: it reads GEMINI_API_KEY.

import { GoogleGenAI } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";
import { margaretResponseSchema } from "@/lib/contracts";
import type { MargaretResponse, Session } from "@/lib/contracts";
import { buildSystemPrompt } from "@/lib/prompts/margaret";

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not configured");
  client ??= new GoogleGenAI({ apiKey: key });
  return client;
}

const TIMEOUT_MS = 25_000;

export async function generateMargaretResponse(
  session: Session,
): Promise<{ response: MargaretResponse; usage: { inputTokens: number; outputTokens: number } }> {
  const ai = getClient();
  const history = session.conversationHistory.slice(-12).map((m) => ({
    role: m.role === "margaret" ? "model" : "user",
    parts: [{ text: m.text }],
  }));

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Gemini request timed out")), TIMEOUT_MS);
  });

  let res: GenerateContentResponse;
  try {
    res = await Promise.race([
      ai.models.generateContent({
        // Default verified live Dec 2026: gemini-2.5-flash returns 404
        // ("no longer available to new users") on current keys.
        model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
        contents: history,
        config: {
          systemInstruction: buildSystemPrompt(session),
          temperature: 0.7,
          maxOutputTokens: 320,
          responseMimeType: "application/json",
        },
      }),
      timeout,
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }

  const text = res.text ?? "";
  if (!text.trim()) throw new Error("Empty Gemini response");
  const parsed: unknown = JSON.parse(text);
  const response = margaretResponseSchema.parse(parsed);

  return {
    response,
    usage: {
      inputTokens: res.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: res.usageMetadata?.candidatesTokenCount ?? 0,
    },
  };
}
