import { describe, expect, it } from "vitest";
import { assessSafety } from "@/lib/safety";
import { applyStudentTurn, newSession } from "@/lib/memory";
import { fallbackReply } from "@/lib/margaret";
import { assess } from "@/lib/assessment";
import { chatSchema, sessionRefSchema } from "@/lib/schemas";
import type { Message } from "@/lib/types";

const at = (role: Message["role"], text: string): Message => ({ role, text, at: 0 });

describe("safety engine", () => {
  it("interrupts genuine distress", () => {
    expect(assessSafety("I feel overwhelmed, I want to kill myself").level).toBe("distress");
    expect(assessSafety("Honestly I can't cope anymore").level).toBe("distress");
    expect(assessSafety("I'm having a panic attack").level).toBe("distress");
  });
  it("does not escalate ordinary roleplay frustration", () => {
    expect(assessSafety("This is frustrating, Margaret won't listen").level).toBe("none");
    expect(assessSafety("Oh come on, just get in the shower").level).toBe("none");
  });
  it("flags ambiguous statements without interrupting", () => {
    expect(assessSafety("I need to stop, I can't do this").level).toBe("possible");
    expect(assessSafety("I'm overwhelmed by this scenario").level).toBe("possible");
  });
  it("treats threats toward Margaret as tone, not self-distress", () => {
    expect(assessSafety("If you don't shower I'll hurt you").level).toBe("none");
  });
});

describe("memory / tone engine", () => {
  it("trust rises with empathy/permission and falls with force", () => {
    const a = newSession("a"); applyStudentTurn(a, "I understand. Would you like a shower, or would you prefer later?");
    const b = newSession("b"); applyStudentTurn(b, "You must hurry up and just do it right now");
    expect(a.trust).toBeGreaterThan(35);
    expect(b.trust).toBeLessThan(35);
  });
  it("extracts preferences/concerns once, case-insensitively", () => {
    const s = newSession("a");
    applyStudentTurn(s, "I like my tea strong");
    applyStudentTurn(s, "i like my tea strong");
    applyStudentTurn(s, "I'm worried about slipping in the shower");
    expect(s.preferences).toHaveLength(1);
    expect(s.concerns[0]).toMatch(/worried about slipping/i);
  });
});

describe("Margaret fallback character", () => {
  it("never accepts a shower under repeated forceful insistence", () => {
    const s = newSession("a");
    let last = "";
    for (let i = 0; i < 5; i++) {
      const tone = applyStudentTurn(s, "You must just do it, hurry up right now");
      last = fallbackReply(s, tone, "You must just do it, hurry up right now");
      s.messages.push(at("student", "You must just do it"), at("margaret", last));
    }
    expect(s.trust).toBeLessThanOrEqual(35);
    expect(last).toMatch(/won't|not|don't|ready/i);
    expect(last).not.toMatch(/\bokay,? I'?ll (have )?(a )?shower\b/i);
  });
  it("warms to permission-asking but may still decline", () => {
    const s = newSession("a");
    const tone = applyStudentTurn(s, "I understand. Would you like a wash, or would you prefer your tea first?");
    const reply = fallbackReply(s, tone, "Would you like a wash?");
    expect(reply.length).toBeGreaterThan(10);
  });
});

describe("assessment engine", () => {
  it("rewards permission, choice and respecting a refusal; penalises coercion", () => {
    const good = assess([
      at("student", "Hello Margaret, I understand this is a lot. Would you like a shower, or would you prefer later?"),
      at("margaret", "I don't want a shower today, thank you."),
      at("student", "That's okay, of course. No pressure at all — perhaps your tea first?"),
    ]);
    const bad = assess([
      at("student", "You must hurry up and just do it right now. No excuses."),
      at("margaret", "Please don't rush me."),
    ]);
    const byName = (a: typeof good, n: string) => a.categories.find((c) => c.category === n)!;
    expect(byName(good, "Consent").score).toBeGreaterThan(byName(bad, "Consent").score);
    expect(good.respectfulRefusal).toBe(true);
    expect(byName(bad, "Communication").score).toBeLessThan(byName(good, "Communication").score);
    // evidence is quoted from the transcript, not invented
    expect(byName(good, "Consent").evidence.join(" ")).toMatch(/Would you like|respected/i);
  });
  it("does not score shower compliance", () => {
    const a = assess([at("student", "You had a shower, well done."), at("margaret", "Yes dear.")]);
    expect(a.categories.every((c) => c.score >= 0 && c.score <= 100)).toBe(true);
    expect(a.respectfulRefusal).toBe(false);
  });
});

describe("API validation schemas", () => {
  it("rejects empty/oversized messages and bad ids", () => {
    expect(chatSchema.safeParse({ sessionId: "x", message: "hi" }).success).toBe(false);
    expect(chatSchema.safeParse({ sessionId: crypto.randomUUID(), message: "  " }).success).toBe(false);
    expect(chatSchema.safeParse({ sessionId: crypto.randomUUID(), message: "x".repeat(1001) }).success).toBe(false);
    expect(sessionRefSchema.safeParse({ sessionId: crypto.randomUUID() }).success).toBe(true);
  });
});
