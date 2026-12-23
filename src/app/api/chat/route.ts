import { NextResponse } from "next/server";
import { chatRequestSchema, type ChatResponse } from "@/lib/contracts";
import { loadSession, saveSession } from "@/lib/store";
import { applyStudentTurn, mergeMemoryUpdates } from "@/lib/memory";
import { assessSafety } from "@/lib/safety";
import { generateMargaretResponse } from "@/lib/ai/gemini";
import { rateLimited } from "@/lib/rate-limit";

// Safety runs BEFORE any dialogue generation and is terminal for the session:
// once escalated, no further Margaret responses are ever produced.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Too many requests — please wait a moment." }, { status: 429 });

  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { sessionId, message } = parsed.data;

  const session = await loadSession(sessionId);
  if (!session) return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });
  if (session.status === "ended") return NextResponse.json({ error: "This session has ended." }, { status: 410 });

  const emptyUpdates = { preferences: [] as string[], concerns: [] as string[] };
  const safety = assessSafety(message);
  if (session.status === "escalated" || safety.level === "distress") {
    session.status = "escalated";
    session.updatedAt = Date.now();
    await saveSession(session);
    const body: ChatResponse = {
      dialogue: null,
      emotionalState: session.behaviourState,
      memoryUpdates: emptyUpdates,
      escalationRequired: true,
      escalationReason: safety.reasons[0] ?? "Session paused by trainer escalation",
      behaviourState: session.behaviourState,
      trust: session.trust,
    };
    return NextResponse.json(body);
  }

  applyStudentTurn(session, message);
  session.conversationHistory.push({ role: "student", text: message, at: Date.now() });

  let generated: Awaited<ReturnType<typeof generateMargaretResponse>>;
  try {
    generated = await generateMargaretResponse(session);
  } catch (err) {
    // Recoverable: persist the student turn + behavioural update, invent nothing.
    session.updatedAt = Date.now();
    await saveSession(session);
    console.error("Gemini generation failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Margaret is unavailable right now. Your message was saved — please try sending again.", recoverable: true },
      { status: 503 },
    );
  }

  const { response, usage } = generated;
  mergeMemoryUpdates(session, response.memoryUpdates);
  // Server-derived behaviourState (from tone/trust) stays authoritative;
  // the model's emotionalState is reported back for display only.
  session.conversationHistory.push({ role: "margaret", text: response.dialogue, at: Date.now() });
  session.updatedAt = Date.now();
  await saveSession(session);
  console.log(JSON.stringify({ event: "gemini_usage", inputTokens: usage.inputTokens, outputTokens: usage.outputTokens }));

  const body: ChatResponse = {
    dialogue: response.dialogue,
    emotionalState: response.emotionalState,
    memoryUpdates: response.memoryUpdates,
    escalationRequired: false,
    escalationReason: null,
    behaviourState: session.behaviourState,
    trust: session.trust,
    usage,
  };
  return NextResponse.json(body);
}
