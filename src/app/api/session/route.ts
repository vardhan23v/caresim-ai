import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { newSession } from "@/lib/memory";
import { saveSession } from "@/lib/store";

export async function POST() {
  const s = newSession(randomUUID());
  await saveSession(s);
  return NextResponse.json({ sessionId: s.id, trust: s.trust, mood: s.mood });
}
