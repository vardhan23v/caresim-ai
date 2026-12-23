import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSession } from "@/lib/memory";
import { saveSession } from "@/lib/store";

export async function POST() {
  const s = createSession(randomUUID());
  await saveSession(s);
  return NextResponse.json({ sessionId: s.id, behaviourState: s.behaviourState, trust: s.trust });
}
