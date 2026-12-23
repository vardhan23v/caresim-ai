---
name: Test-Driven Development
description: Use when implementing any CareSim feature or bugfix. Write a failing test first, watch it fail, then minimal code to pass. Applies to engines, API contracts, and key user journeys.
license: MIT (adapted; see SKILLS_REFERENCE.md)
---

# Test-Driven Development (CareSim adaptation)

Core rule: **if you didn't watch the test fail, you don't know it tests the
right thing.** Adapted pragmatically for this codebase:

## Workflow
1. **Pick the layer.** Pure logic (safety/memory/assessment) → Vitest unit
   test in `tests/`. API behaviour → `tests/` integration with the Gemini
   module mocked at the boundary (`vi.mock("@/lib/ai/gemini")`). User journey
   → Playwright in `e2e/`.
2. **Write the failing test** expressing the requirement (e.g. T06 distress
   escalates, T10 respectful refusal scores positively). Run it; confirm it
   fails for the right reason (assertion, not import error).
3. **Minimal code to pass.** Smallest change in the owning engine
   (`src/lib/memory`, `safety`, `assessment`, `ai`) — no speculative features.
4. **Refactor only with green tests.** Re-run: `npm run typecheck && npm run
   lint && npm test` (see `verification-before-completion`).

## Exceptions (state them explicitly)
- Configuration, docs, and one-off probes: verify by command/output instead.
- Live Gemini behaviour cannot be unit-tested with a real key in CI: mock the
  boundary in tests; verify live behaviour manually against production.

## CareSim test map (IMPLEMENTATION_PLAN.md §10)
T01 greeting · T02 forceful→defensive · T03 respectful→trust · T04/T05 memory
recall · T06 distress→escalation · T07 ordinary frustration ≠ escalation ·
T09 Gemini down→recoverable error · T10/T11 consent scoring · T13
post-escalation silence · T14 session isolation · T15 invalid AI output.
