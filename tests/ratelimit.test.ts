import { describe, expect, it } from "vitest";
import { rateLimitedAsync } from "@/lib/rate-limit";

describe("rate limiter (memory fallback when Redis env unset)", () => {
  it("allows up to the limit then blocks the same key only", async () => {
    const key = `test-${crypto.randomUUID()}`;
    for (let i = 0; i < 30; i++) expect(await rateLimitedAsync(key)).toBe(false);
    expect(await rateLimitedAsync(key)).toBe(true);
    expect(await rateLimitedAsync(`${key}-other`)).toBe(false);
  });
});
