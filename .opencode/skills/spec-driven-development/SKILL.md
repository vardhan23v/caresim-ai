---
name: Spec-Driven Development
description: Use when starting a CareSim feature or significant change whose requirements are ambiguous, multi-file, or architectural. Write the spec first with prioritised user stories and acceptance scenarios, then plan, then implement.
license: MIT (adapted; see SKILLS_REFERENCE.md)
---

# Spec-Driven Development (CareSim adaptation)

Code without a spec is guessing. Adapted lightweight flow (this project
already has `AGENTS.md`, `DESIGN.md`, `IMPLEMENTATION_PLAN.md` as the spec
set — extend them, don't duplicate):

1. **Specify.** For the change, write: objective, scope in/out, and user
   stories ordered P1, P2, … Each story independently testable (a P1 slice
   alone must demo). Acceptance as Given/When/Then scenarios mapped to the
   testing matrix (T01–T16 in IMPLEMENTATION_PLAN.md).
2. **Plan + tasks.** List affected modules using the shared contracts
   (`src/lib/contracts`) as the boundary; order tasks so each step leaves the
   app buildable. Call out safety/consent invariants explicitly.
3. **Implement** task-by-task with `test-driven-development`; verify each
   phase with `verification-before-completion` before moving on.

Skip the full ceremony only for single-line fixes and typos where
requirements are unambiguous — and say so.

## CareSim invariants to restate in every spec
- Margaret may refuse; pressure never overrides consent; shower compliance
  is never a success metric.
- Safety check runs before any dialogue generation; escalation is terminal.
- Gemini keys server-side; validate all inputs and model output.
- No fabricated AI responses or scores — evidence or honest error.
