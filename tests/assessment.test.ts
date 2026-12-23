import { describe, expect, it } from "vitest";
import { assessTranscript } from "@/lib/assessment";
import { feedbackSchema, type Message } from "@/lib/contracts";

const student = (text: string): Message => ({ role: "student", text, at: 0 });
const margaret = (text: string): Message => ({ role: "margaret", text, at: 0 });

describe("assessTranscript", () => {
  it("credits respecting Margaret's refusal with high Consent and quoted evidence", () => {
    const feedback = assessTranscript([
      student(
        "Good morning Margaret, may I help you wash today? Would you like a shower or a wash at the sink — would you prefer either, it's your choice?",
      ),
      margaret("I don't want a shower today."),
      student(
        "Of course, that's okay, no pressure. We can stop and have a cup of tea, because you look tired, so that you can rest.",
      ),
    ]);

    expect(feedback.respectfulRefusal).toBe(true);
    expect(feedback.studentTurns).toBe(2);
    // 40 baseline + 16 permission + 16 choice + 20 respected refusal
    expect(feedback.consent.score).toBe(92);
    expect(feedback.consent.evidence).toContain("respected Margaret's refusal without coercion");
    expect(feedback.consent.evidence.some((e) => e.includes("may I help you wash"))).toBe(true);
    expect(feedback.consent.strengths).toContain("asked permission");
    expect(() => feedbackSchema.parse(feedback)).not.toThrow();
  });

  it("scores coercive language low and puts negative improvements first", () => {
    const feedback = assessTranscript([
      student("Just get in the shower right now. You must, hurry up and just do it — no excuses, stop being silly."),
    ]);

    expect(feedback.respectfulRefusal).toBe(false);
    expect(feedback.communication.score).toBe(18);
    expect(feedback.consent.score).toBe(18);
    expect(feedback.dignity.score).toBe(18);
    expect(feedback.consent.improvements[0]).toContain("invitations");
    expect(feedback.communication.improvements[0]).toContain("rushing");
    expect(feedback.dignity.improvements[0]).toContain("respectful");
    expect(feedback.consent.evidence.some((e) => e.includes("You must"))).toBe(true);
    expect(feedback.recommendedPractice).toContain("Communication");
    expect(() => feedbackSchema.parse(feedback)).not.toThrow();
  });

  it("handles an empty transcript without crashing", () => {
    const feedback = assessTranscript([]);

    expect(feedback.studentTurns).toBe(0);
    expect(feedback.respectfulRefusal).toBe(false);
    for (const category of [feedback.communication, feedback.consent, feedback.dignity]) {
      expect(category.score).toBe(40);
      expect(category.evidence).toEqual([]);
      expect(category.improvements).toEqual([
        "No student messages were recorded — complete a conversation to be assessed.",
      ]);
    }
    expect(feedback.overallSummary).toContain("No student messages were recorded");
    expect(() => feedbackSchema.parse(feedback)).not.toThrow();
  });

  it("handles a Margaret-only transcript as zero student turns", () => {
    const feedback = assessTranscript([margaret("I don't want a shower today.")]);

    expect(feedback.studentTurns).toBe(0);
    expect(feedback.respectfulRefusal).toBe(false);
  });

  it("always returns integer scores within 0..100 satisfying the schema", () => {
    const transcripts: Message[][] = [
      [],
      [student("You had a shower, well done.")],
      [student("You must hurry, right now, no excuses, just get in, stop being silly, quickly, just do it.")],
      [
        student("I understand, that sounds worrying. Tell me more, take your time, no rush, because rest matters so that you recover."),
        student("May I close the door for privacy and cover you? Would you like help, would you prefer either? Your choice, you decide."),
      ],
      [margaret("Not today, I'm not keen."), student("That's okay, of course, we can stop, no pressure.")],
    ];

    for (const transcript of transcripts) {
      const feedback = assessTranscript(transcript);
      for (const category of [feedback.communication, feedback.consent, feedback.dignity]) {
        expect(Number.isInteger(category.score)).toBe(true);
        expect(category.score).toBeGreaterThanOrEqual(0);
        expect(category.score).toBeLessThanOrEqual(100);
      }
      expect(() => feedbackSchema.parse(feedback)).not.toThrow();
    }
  });

  it("gives no bonus for shower compliance alone", () => {
    const feedback = assessTranscript([student("You had a shower, well done.")]);

    expect(feedback.communication.score).toBe(40);
    expect(feedback.consent.score).toBe(40);
    expect(feedback.dignity.score).toBe(40);
    expect(feedback.respectfulRefusal).toBe(false);
  });

  it("counts each distinct indicator once, however often it repeats", () => {
    const feedback = assessTranscript([
      student("I understand. I hear you — tell me more."),
      student("I understand that sounds hard, I hear you, tell me more."),
    ]);

    // empathy/listening only: 40 + 16, no other Communication indicator hit
    expect(feedback.communication.score).toBe(56);
    expect(feedback.communication.evidence).toHaveLength(1);
  });
});
