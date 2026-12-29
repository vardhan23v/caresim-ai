import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { sessionCreateSchema } from "@/lib/contracts";
import { createSession } from "@/lib/memory";
import { saveSession } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = sessionCreateSchema.safeParse(body ?? {});
  if (!parsed.success) return NextResponse.json({ error: "Invalid scenario or difficulty." }, { status: 400 });
  const s = createSession(randomUUID(), parsed.data.scenarioId, parsed.data.difficulty);
  await saveSession(s);
  return NextResponse.json({ sessionId: s.id, scenarioId: s.scenarioId, behaviourState: s.behaviourState, trust: s.trust });
}
