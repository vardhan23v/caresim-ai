import { NextResponse } from "next/server";
import { chatRequestSchema, type ChatResponse } from "@/lib/contracts";
import { runChatWorkflow } from "@/lib/agent/graph";
import { rateLimitedAsync } from "@/lib/rate-limit";

// Thin HTTP adapter over the LangGraph workflow. Safety runs inside the
// graph before any model call; contracts/status codes unchanged.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (await rateLimitedAsync(ip)) return NextResponse.json({ error: "Too many requests — please wait a moment." }, { status: 429 });

  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { sessionId, message } = parsed.data;

  const outcome = await runChatWorkflow(sessionId, message);
  const emptyUpdates = { preferences: [] as string[], concerns: [] as string[] };

  switch (outcome.kind) {
    case "not_found":
      return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });
    case "ended":
      return NextResponse.json({ error: "This session has ended." }, { status: 410 });
    case "escalated": {
      const body: ChatResponse = {
        dialogue: null,
        emotionalState: outcome.session.behaviourState,
        memoryUpdates: emptyUpdates,
        escalationRequired: true,
        escalationReason: outcome.reason,
        behaviourState: outcome.session.behaviourState,
        trust: outcome.session.trust,
        hint: null,
      };
      return NextResponse.json(body);
    }
    case "error":
      console.error("Gemini generation failed:", outcome.message);
      return NextResponse.json(
        { error: "Margaret is unavailable right now. Your message was saved — please try sending again.", recoverable: true },
        { status: 503 },
      );
    case "response": {
      console.log(JSON.stringify({ event: "gemini_usage", inputTokens: outcome.usage.inputTokens, outputTokens: outcome.usage.outputTokens }));
      const body: ChatResponse = {
        dialogue: outcome.response.dialogue,
        emotionalState: outcome.response.emotionalState,
        memoryUpdates: outcome.response.memoryUpdates,
        escalationRequired: false,
        escalationReason: null,
        behaviourState: outcome.session.behaviourState,
        trust: outcome.session.trust,
        hint: outcome.hint,
        usage: outcome.usage,
      };
      return NextResponse.json(body);
    }
  }
}
