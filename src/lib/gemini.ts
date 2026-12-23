import { GoogleGenAI } from "@google/genai";
import type { SessionState } from "./types";
import { systemPrompt } from "./margaret";

// Server-only Gemini integration. Throws on missing key / API failure;
// the route handler catches and uses the deterministic fallback.

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not configured");
  client ??= new GoogleGenAI({ apiKey: key });
  return client;
}

export async function geminiReply(s: SessionState): Promise<string> {
  const ai = getClient();
  const history = s.messages.slice(-12).map((m) => ({
    role: m.role === "margaret" ? "model" : "user",
    parts: [{ text: m.text }],
  }));
  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
    contents: history,
    config: { systemInstruction: systemPrompt(s), temperature: 0.7, maxOutputTokens: 320 },
  });
  const text = (res.text ?? "").trim();
  if (!text) throw new Error("Empty Gemini response");
  return text.slice(0, 1000); // validate/truncate model output before use
}
