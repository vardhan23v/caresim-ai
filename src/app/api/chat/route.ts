import { NextResponse } from "next/server";
import { chatSchema } from "@/lib/schemas";
import { loadSession, saveSession } from "@/lib/store";
import { applyStudentTurn } from "@/lib/memory";
import { assessSafety, ESCALATION_MESSAGE } from "@/lib/safety";
import { geminiReply } from "@/lib/gemini";
import { fallbackReply } from "@/lib/margaret";
import { rateLimited } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Too many requests — please wait a moment." }, { status: 429 });

  const parsed = chatSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { sessionId, message } = parsed.data;

  const session = await loadSession(sessionId);
  if (!session) return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });
  if (session.ended) return NextResponse.json({ error: "This session has ended." }, { status: 410 });

  // Safety first, before any dialogue generation. Escalation is terminal
  // for this session: no roleplay continuation, no auto-resume.
  const safety = assessSafety(message);
  if (session.escalated || safety.level === "distress") {
    session.escalated = true;
    await saveSession(session);
    return NextResponse.json({ escalated: true, message: ESCALATION_MESSAGE, trust: session.trust, mood: session.mood });
  }

  const tone = applyStudentTurn(session, message);
  session.messages.push({ role: "student", text: message, at: Date.now() });

  let reply: string;
  try {
    reply = await geminiReply(session);
  } catch {
    reply = fallbackReply(session, tone, message); // key absent / API down: sim stays usable
  }
  session.messages.push({ role: "margaret", text: reply, at: Date.now() });
  await saveSession(session);

  return NextResponse.json({
    escalated: false,
    // "possible" is surfaced for UI/trainer awareness but does not interrupt.
    safetyNote: safety.level === "possible" ? safety.reasons[0] : null,
    reply, trust: session.trust, mood: session.mood,
  });
}
