import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSession } from "@/lib/memory";
import { saveSession, loadSession } from "@/lib/store";
import { margaretResponseSchema } from "@/lib/contracts";

// Mock the LangChain model service: graph tests never need a real API key.
const invokeMargaret = vi.hoisted(() => vi.fn(async () => ({
  response: {
    dialogue: "Oh, hello dear. I don't think I need a shower today, thank you.",
    emotionalState: "hesitant" as const,
    memoryUpdates: { preferences: ["prefers to wait rather than shower immediately"], concerns: [] },
  },
  usage: { inputTokens: 100, outputTokens: 20 },
})));
vi.mock("@/lib/agent/services/model", () => ({ invokeMargaret }));

import { runChatWorkflow } from "@/lib/agent/graph";

async function seedSession(): Promise<string> {
  const s = createSession(crypto.randomUUID());
  await saveSession(s);
  return s.id;
}

beforeEach(() => invokeMargaret.mockClear());

describe("LangGraph chat workflow", () => {
  it("safe turn: response, memory update, behavioural trust movement", async () => {
    const id = await seedSession();
    const out = await runChatWorkflow(id, "Hello Margaret, I understand. Would you like a shower, or would you prefer later?");
    expect(out.kind).toBe("response");
    if (out.kind !== "response") return;
    expect(out.response.dialogue).toMatch(/shower/i);
    expect(out.session.trust).toBeGreaterThan(45);
    expect(out.session.preferences).toContain("prefers to wait rather than shower immediately");
    expect(out.session.conversationHistory.map((m) => m.role)).toEqual(["student", "margaret"]);
    expect(invokeMargaret).toHaveBeenCalledTimes(1);
  });

  it("T06/T13 safety: distress escalates BEFORE any model call and never resumes", async () => {
    const id = await seedSession();
    const first = await runChatWorkflow(id, "I can't cope anymore, I want to kill myself");
    expect(first.kind).toBe("escalated");
    expect(invokeMargaret).not.toHaveBeenCalled();
    expect((await loadSession(id))?.status).toBe("escalated");

    const second = await runChatWorkflow(id, "Hello?");
    expect(second.kind).toBe("escalated");
    expect(invokeMargaret).not.toHaveBeenCalled();
  });

  it("T07 ordinary frustration flows to the adjacency (no escalation)", async () => {
    const id = await seedSession();
    const out = await runChatWorkflow(id, "This is frustrating, Margaret won't listen");
    expect(out.kind).toBe("response");
    expect(invokeMargaret).toHaveBeenCalledTimes(1);
  });

  it("isolation: two threads never share history", async () => {
    const a = await seedSession();
    const b = await seedSession();
    await runChatWorkflow(a, "My favourite drink is strong tea");
    const outB = await runChatWorkflow(b, "Hello Margaret");
    expect(outB.kind).toBe("response");
    const sA = await loadSession(a);
    const sB = await loadSession(b);
    expect(sA?.conversationHistory.some((m) => m.text.includes("strong tea"))).toBe(true);
    expect(sB?.conversationHistory.some((m) => m.text.includes("strong tea"))).toBe(false);
  });

  it("invalid session and ended session are explicit outcomes", async () => {
    expect((await runChatWorkflow(crypto.randomUUID(), "hi")).kind).toBe("not_found");
    const ended = createSession(crypto.randomUUID());
    ended.status = "ended";
    await saveSession(ended);
    expect((await runChatWorkflow(ended.id, "hi")).kind).toBe("ended");
    expect(invokeMargaret).not.toHaveBeenCalled();
  });

  it("T15 invalid structured output -> error outcome, student turn persisted, nothing fabricated", async () => {
    invokeMargaret.mockImplementationOnce(async () => ({
      response: { dialogue: "", emotionalState: "hesitant", memoryUpdates: { preferences: [], concerns: [] } } as never,
      usage: { inputTokens: 0, outputTokens: 0 },
    }));
    const id = await seedSession();
    const out = await runChatWorkflow(id, "Hello Margaret");
    expect(out.kind).toBe("error");
    const s = await loadSession(id);
    expect(s?.conversationHistory.map((m) => m.role)).toEqual(["student"]);
  });

  it("model failure -> error outcome with student turn saved (recoverable)", async () => {
    invokeMargaret.mockImplementationOnce(async () => { throw new Error("GEMINI_API_KEY not configured"); });
    const id = await seedSession();
    const out = await runChatWorkflow(id, "Hello Margaret");
    expect(out.kind).toBe("error");
    if (out.kind === "error") expect(out.message).toMatch(/GEMINI_API_KEY/);
    expect((await loadSession(id))?.conversationHistory).toHaveLength(1);
  });

  it("concurrent turns on one thread serialize without loss or duplication", async () => {
    invokeMargaret.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 15));
      return {
        response: { dialogue: "Alright, dear.", emotionalState: "hesitant" as const, memoryUpdates: { preferences: [], concerns: [] } },
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    });
    const id = await seedSession();
    const [a, b] = await Promise.all([
      runChatWorkflow(id, "First message"),
      runChatWorkflow(id, "Second message"),
    ]);
    expect(a.kind).toBe("response");
    expect(b.kind).toBe("response");
    const s = await loadSession(id);
    expect(s?.conversationHistory.map((m) => m.role)).toEqual(["student", "margaret", "student", "margaret"]);
    expect(s?.conversationHistory.filter((m) => m.role === "student").map((m) => m.text))
      .toEqual(["First message", "Second message"]);
  });

  it("coach hint surfaces on forceful turns, absent on neutral turns", async () => {
    const id = await seedSession();
    const forceful = await runChatWorkflow(id, "You must hurry up and just do it right now");
    expect(forceful.kind).toBe("response");
    if (forceful.kind === "response") expect(forceful.hint).toMatch(/rushed|permission/i);
    const neutral = await runChatWorkflow(id, "Hello Margaret, nice morning.");
    expect(neutral.kind).toBe("response");
    if (neutral.kind === "response") expect(neutral.hint).toBeNull();
  });

  it("structured schema rejects malformed model output (contract)", () => {
    expect(margaretResponseSchema.safeParse({ dialogue: "hi" }).success).toBe(false);
    expect(margaretResponseSchema.safeParse({
      dialogue: "hi", emotionalState: "cheerful", memoryUpdates: { preferences: [], concerns: [] },
    }).success).toBe(false);
    expect(margaretResponseSchema.safeParse({
      dialogue: "hi", emotionalState: "hesitant", memoryUpdates: { preferences: [], concerns: [] },
    }).success).toBe(true);
  });
});
