import { describe, expect, it } from "vitest";
import { SCENARIOS, SCENARIO_IDS } from "@/lib/scenarios";
import { createSession, analyzeTone } from "@/lib/memory";
import { buildSystemPrompt } from "@/lib/prompts/margaret";
import { coachHint } from "@/lib/agent/nodes/memory";

describe("scenario library", () => {
  it("has shower, medication and mealtime scenarios with care tasks", () => {
    expect(SCENARIO_IDS).toEqual(["shower", "medication", "mealtime"]);
    for (const id of SCENARIO_IDS) {
      expect(SCENARIOS[id].title.length).toBeGreaterThan(3);
      expect(SCENARIOS[id].careTaskLabel.length).toBeGreaterThan(3);
      expect(SCENARIOS[id].intro.length).toBeGreaterThan(20);
    }
    expect(SCENARIOS.shower.careTaskLabel).toMatch(/shower/i);
    expect(SCENARIOS.medication.careTaskLabel).toMatch(/medication/i);
  });

  it("createSession honours scenario + difficulty, defaults to shower/standard", () => {
    const dflt = createSession("a");
    expect(dflt.scenarioId).toBe("shower");
    expect(dflt.trust).toBe(45);
    expect(dflt.behaviourState).toBe("hesitant");

    const guarded = createSession("b", "medication", "guarded");
    expect(guarded.scenarioId).toBe("medication");
    expect(guarded.trust).toBe(30);
    expect(guarded.behaviourState).toBe("defensive");

    const gentle = createSession("c", "mealtime", "gentle");
    expect(gentle.trust).toBe(60);
    expect(gentle.behaviourState).toBe("comfortable");
  });

  it("system prompt is scenario-specific but keeps the refusal rule", () => {
    const med = createSession("m", "medication", "standard");
    const prompt = buildSystemPrompt(med);
    expect(prompt).toMatch(/medication/i);
    expect(prompt).toMatch(/may refuse/i);
    expect(prompt).toMatch(/never (agree|comply).*insist/i);
    const shower = buildSystemPrompt(createSession("s", "shower", "standard"));
    expect(shower).toMatch(/shower/i);
  });
});

describe("coach hints (deterministic, from tone)", () => {
  it("forceful/rushed turns get a corrective hint", () => {
    const hint = coachHint(analyzeTone("You must hurry up and just do it right now"), "hesitant");
    expect(hint).toMatch(/rushed|permission/i);
  });
  it("accepting a refusal after defensiveness gets a positive hint", () => {
    const hint = coachHint(analyzeTone("That's okay, of course. No pressure at all."), "defensive");
    expect(hint).toMatch(/trust/i);
  });
  it("neutral turns get no hint (no spam)", () => {
    expect(coachHint(analyzeTone("Hello Margaret, nice morning."), "hesitant")).toBeNull();
  });
});
