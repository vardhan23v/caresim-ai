import { NextResponse } from "next/server";
import { sessionRefSchema } from "@/lib/schemas";
import { loadSession, saveSession } from "@/lib/store";
import { assess } from "@/lib/assessment";

export async function POST(req: Request) {
  const parsed = sessionRefSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const session = await loadSession(parsed.data.sessionId);
  if (!session) return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });

  const assessment = assess(session.messages);
  session.ended = true; // feedback ends the session; chat then returns 410
  await saveSession(session);
  return NextResponse.json({ assessment });
}
