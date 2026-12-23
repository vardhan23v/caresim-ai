import { NextResponse } from "next/server";
import { feedbackSchema, sessionRefSchema } from "@/lib/contracts";
import { loadSession, saveSession } from "@/lib/store";
import { assessTranscript } from "@/lib/assessment";

export async function POST(req: Request) {
  const parsed = sessionRefSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const session = await loadSession(parsed.data.sessionId);
  if (!session) return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });

  // Scores come only from the server-side transcript — client data untrusted.
  const feedback = feedbackSchema.parse(assessTranscript(session.conversationHistory));
  if (session.status === "active") session.status = "ended";
  session.updatedAt = Date.now();
  await saveSession(session);
  return NextResponse.json({ feedback });
}
