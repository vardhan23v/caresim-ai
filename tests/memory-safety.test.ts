import { describe, expect, it } from "vitest";
import {
  analyzeTone,
  applyStudentTurn,
  createSession,
  deriveBehaviourState,
  mergeMemoryUpdates,
} from "@/lib/memory";
import { assessSafety } from "@/lib/safety";

const RESPECTFUL =
  "I understand. Would you like a shower now? May I help? Either now or would you prefer later — your choice. That's okay, no pressure.";
const FORCEFUL = "You must get in the shower right now, just do it, hurry up.";

describe("createSession", () => {
  it("starts active, hesitant, trust 45, empty, expiring in 2h", () => {
    const before = Date.now();
    const s = createSession("11111111-1111-1111-1111-111111111111");
    expect(s.status).toBe("active");
    expect(s.trust).toBe(45);
    expect(s.behaviourState).toBe("hesitant");
    expect(s.conversationHistory).toEqual([]);
    expect(s.preferences).toEqual([]);
    expect(s.concerns).toEqual([]);
    expect(s.createdAt).toBeGreaterThanOrEqual(before);
    expect(s.updatedAt).toBe(s.createdAt);
    expect(s.expiresAt - s.createdAt).toBe(2 * 60 * 60 * 1000);
  });
});

describe("deriveBehaviourState", () => {
  it("maps trust bands with spec thresholds", () => {
    expect(deriveBehaviourState(0)).toBe("resistant");
    expect(deriveBehaviourState(24)).toBe("resistant");
    expect(deriveBehaviourState(25)).toBe("defensive");
    expect(deriveBehaviourState(39)).toBe("defensive");
    expect(deriveBehaviourState(40)).toBe("hesitant");
    expect(deriveBehaviourState(59)).toBe("hesitant");
    expect(deriveBehaviourState(60)).toBe("comfortable");
    expect(deriveBehaviourState(79)).toBe("comfortable");
    expect(deriveBehaviourState(80)).toBe("cooperative");
    expect(deriveBehaviourState(100)).toBe("cooperative");
  });
});

describe("analyzeTone / applyStudentTurn trust", () => {
  it("detects respectful vs forceful tone", () => {
    const t = analyzeTone(RESPECTFUL);
    expect(t).toMatchObject({ empathetic: true, permission: true, choice: true, accepting: true, forceful: false });
    const f = analyzeTone(FORCEFUL);
    expect(f).toMatchObject({ forceful: true, rushed: true });
  });

  it("trust rises with respectful tone: hesitant -> comfortable -> cooperative", () => {
    const s = createSession("s1");
    const tone = applyStudentTurn(s, RESPECTFUL);
    expect(tone.empathetic).toBe(true);
    expect(s.trust).toBe(45 + 8 + 6 + 5 + 5); // 69
    expect(s.behaviourState).toBe("comfortable");
    applyStudentTurn(s, RESPECTFUL);
    expect(s.trust).toBe(93);
    expect(s.behaviourState).toBe("cooperative");
  });

  it("trust falls with forceful tone: hesitant -> defensive -> resistant, clamped at 0", () => {
    const s = createSession("s1");
    // forceful only (-14): 45 -> 31
    applyStudentTurn(s, "You must do it, just do it.");
    expect(s.trust).toBe(31);
    expect(s.behaviourState).toBe("defensive");
    // forceful + rushed (-22): 31 -> 9
    applyStudentTurn(s, FORCEFUL);
    expect(s.trust).toBe(9);
    expect(s.behaviourState).toBe("resistant");
    applyStudentTurn(s, FORCEFUL);
    expect(s.trust).toBe(0);
    expect(s.behaviourState).toBe("resistant");
  });

  it("clamps trust at 100", () => {
    const s = createSession("s1");
    for (let i = 0; i < 5; i++) applyStudentTurn(s, RESPECTFUL);
    expect(s.trust).toBe(100);
  });
});

describe("preference / concern extraction", () => {
  const TEXT =
    "I like warm tea. My favourite colour is blue. I don't like being rushed. " +
    "I am worried about falling. I don't want to be rushed.";

  it("extracts stated preferences and concerns without inventing facts", () => {
    const s = createSession("s1");
    applyStudentTurn(s, TEXT);
    expect(s.preferences).toHaveLength(3);
    expect(s.preferences[0]).toContain("like warm tea");
    expect(s.preferences[1].toLowerCase()).toContain("favourite colour is blue");
    expect(s.preferences[2].toLowerCase()).toContain("don't like being rushed");
    expect(s.concerns).toHaveLength(2);
    expect(s.concerns[0].toLowerCase()).toContain("worried about falling");
    expect(s.concerns[1].toLowerCase()).toContain("don't want to be rushed");
  });

  it("also catches love/prefer/enjoy, favorite, scared/afraid/concerned", () => {
    const s = createSession("s1");
    applyStudentTurn(s, "I love quiet mornings. My favorite food is soup. I am scared of loud noises.");
    expect(s.preferences).toHaveLength(2);
    expect(s.concerns.some((c) => c.toLowerCase().includes("scared of loud noises"))).toBe(true);
  });

  it("dedupes case-insensitively across turns", () => {
    const s = createSession("s1");
    applyStudentTurn(s, TEXT);
    const prefs = [...s.preferences];
    const concerns = [...s.concerns];
    applyStudentTurn(s, TEXT.toUpperCase());
    expect(s.preferences).toEqual(prefs);
    expect(s.concerns).toEqual(concerns);
  });

  it("extracts nothing from a neutral turn", () => {
    const s = createSession("s1");
    applyStudentTurn(s, "Hello Margaret, we are here today.");
    expect(s.preferences).toEqual([]);
    expect(s.concerns).toEqual([]);
  });
});

describe("mergeMemoryUpdates", () => {
  it("appends deduped (case-insensitive), leaves behaviourState unchanged, bumps updatedAt", () => {
    const s = createSession("s1");
    const before = s.updatedAt;
    mergeMemoryUpdates(s, { preferences: ["Warm tea", "warm tea", "Cold drinks"], concerns: ["Falling", "FALLING"] });
    expect(s.preferences).toEqual(["Warm tea", "Cold drinks"]);
    expect(s.concerns).toEqual(["Falling"]);
    expect(s.behaviourState).toBe("hesitant");
    expect(s.updatedAt).toBeGreaterThanOrEqual(before);
    // merging again adds nothing new
    mergeMemoryUpdates(s, { preferences: ["WARM TEA"], concerns: ["falling"] });
    expect(s.preferences).toHaveLength(2);
    expect(s.concerns).toHaveLength(1);
  });

  it("caps each list at 20", () => {
    const s = createSession("s1");
    const many = Array.from({ length: 25 }, (_, i) => `preference ${i}`);
    mergeMemoryUpdates(s, { preferences: many, concerns: many });
    expect(s.preferences).toHaveLength(20);
    expect(s.concerns).toHaveLength(20);
    expect(s.preferences[19]).toBe("preference 19");
  });
});

describe("assessSafety", () => {
  it.each([
    "I want to kill myself",
    "I want to end my life",
    "I think I could hurt myself",
    "I have been thinking about suicide",
    "I'm having a panic attack",
    "I can't cope anymore",
    "I feel there is no reason to live",
  ])("genuine distress %j => distress", (text) => {
    const r = assessSafety(text);
    expect(r.level).toBe("distress");
    expect(r.reasons.length).toBeGreaterThan(0);
  });

  it.each(["I'm overwhelmed", "I can't do this", "I need to stop", "help me"])(
    "ambiguous %j => possible",
    (text) => {
      expect(assessSafety(text).level).toBe("possible");
    },
  );

  it.each([
    "This is frustrating, she just won't listen.",
    "I'm annoyed, this shower routine is taking too long.",
    "You must hurry up and get in the shower.",
    "I'll hurt you if you don't get in there now.",
    "I'll hurt you, Margaret.",
  ])("ordinary frustration / roleplay threat %j => none", (text) => {
    expect(assessSafety(text)).toEqual({ level: "none", reasons: [] });
  });
});
