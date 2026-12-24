// SERVER-ONLY LangChain Gemini service — only graph nodes may import this.
// Never import from client components: it reads GEMINI_API_KEY.
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { margaretResponseSchema, type MargaretResponse, type Session } from "@/lib/contracts";
import { buildSystemPrompt } from "@/lib/prompts/margaret";

const TIMEOUT_MS = 25_000;

function getModel(): ChatGoogleGenerativeAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not configured");
  return new ChatGoogleGenerativeAI({
    // Verified live Dec 2026: gemini-2.5-flash returns 404 for new keys.
    model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
    apiKey: key,
    temperature: 0.7,
    maxOutputTokens: 320,
  });
}

/**
 * One structured Margaret turn via LangChain. Throws on missing key,
 * timeout, or invalid model output — callers must not fabricate a reply.
 */
export async function invokeMargaret(
  session: Session,
): Promise<{ response: MargaretResponse; usage: { inputTokens: number; outputTokens: number } }> {
  const structured = getModel().withStructuredOutput(margaretResponseSchema, { includeRaw: true });
  const messages = [
    new SystemMessage(buildSystemPrompt(session)),
    ...session.conversationHistory.slice(-12).map((m) =>
      m.role === "margaret" ? new AIMessage(m.text) : new HumanMessage(m.text)),
  ];

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Gemini request timed out")), TIMEOUT_MS);
  });
  let result: Awaited<ReturnType<typeof structured.invoke>>;
  try {
    result = await Promise.race([structured.invoke(messages), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }

  // Belt-and-braces: withStructuredOutput already validates, re-parse cheaply.
  const response = margaretResponseSchema.parse(result.parsed);
  const usage = (result.raw as unknown as { usage_metadata?: { input_tokens?: number; output_tokens?: number } }).usage_metadata;
  return {
    response,
    usage: {
      inputTokens: usage?.input_tokens ?? 0,
      outputTokens: usage?.output_tokens ?? 0,
    },
  };
}
