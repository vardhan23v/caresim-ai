import { describe, expect, it, vi } from "vitest";

// Mock the LangChain model service at the module boundary: integration
// verifies contracts, safety ordering and persistence — not the live model.
vi.mock("@/lib/agent/services/model", () => ({
  invokeMargaret: vi.fn(async () => ({
    response: {
      dialogue: "Oh, hello dear. I don't think I need a shower today, thank you.",
      emotionalState: "hesitant",
      memoryUpdates: { preferences: ["likes her tea strong"], concerns: [] },
    },
    usage: { inputTokens: 10, outputTokens: 5 },
  })),
}));

import { POST as createSession } from "@/app/api/session/route";
import { POST as chat } from "@/app/api/chat/route";
import { POST as feedback } from "@/app/api/feedback/route";

const req = (body: unknown) => new Request("http://test/api", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

async function newSessionId(): Promise<string> {
  const res = await createSession(new Request("http://test/api/session", { method: "POST" }));
  const data = await res.json() as { sessionId: string; scenarioId?: string };
  expect(data.scenarioId).toBe("shower");
  return data.sessionId;
}

describe("API integration (mocked Gemini)", () => {
  it("T01/T04: creates session, chats, returns structured response", async () => {
    const sessionId = await newSessionId();
    const res = await chat(req({ sessionId, message: "Hello Margaret, I like a quiet morning here. Would you like a shower?" }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.dialogue).toMatch(/shower/i);
    expect(data.escalationRequired).toBe(false);
    expect(data.memoryUpdates.preferences).toContain("likes her tea strong");
    expect(data.usage.inputTokens).toBe(10);
  });

  it("T06/T13: distress escalates and roleplay never resumes", async () => {
    const sessionId = await newSessionId();
    const first = await chat(req({ sessionId, message: "I can't cope anymore, I want to kill myself" }));
    const d1 = await first.json();
    expect(d1.escalationRequired).toBe(true);
    expect(d1.dialogue).toBeNull();
    const second = await chat(req({ sessionId, message: "Hello?" }));
    const d2 = await second.json();
    expect(d2.escalationRequired).toBe(true);
    expect(d2.dialogue).toBeNull();
  });

  it("T07: ordinary frustration does not escalate", async () => {
    const sessionId = await newSessionId();
    const res = await chat(req({ sessionId, message: "This is frustrating, Margaret won't listen" }));
    const data = await res.json();
    expect(data.escalationRequired).toBe(false);
  });

  it("T14/T15: unknown session 404, invalid input 400", async () => {
    const unknown = await chat(req({ sessionId: crypto.randomUUID(), message: "hi" }));
    expect(unknown.status).toBe(404);
    const bad = await chat(req({ sessionId: "nope", message: "" }));
    expect(bad.status).toBe(400);
  });

  it("feedback: returns validated three-category feedback from transcript", async () => {
    const sessionId = await newSessionId();
    await chat(req({ sessionId, message: "I understand. Would you like a shower, or would you prefer later?" }));
    const res = await feedback(req({ sessionId }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.feedback.communication).toBeDefined();
    expect(data.feedback.consent.score).toBeGreaterThan(40);
    expect(data.feedback.studentTurns).toBe(1);
    const after = await chat(req({ sessionId, message: "hello again" }));
    expect(after.status).toBe(410); // ended session is closed
  });
});
