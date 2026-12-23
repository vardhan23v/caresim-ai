---
name: Systematic Debugging
description: Use when encountering any bug, test failure, or unexpected behaviour in CareSim AI, before proposing fixes. Find root cause first; symptom fixes are failure.
license: MIT (adapted; see SKILLS_REFERENCE.md)
---

# Systematic Debugging (CareSim adaptation)

Core rule: **no fixes without root-cause investigation first.**

## The four phases

1. **Reproduce & gather evidence.** Re-run the failing test/command; read the
   full error (browser console, server log, API response body). Note exact
   inputs, environment (local vs production, browser), and timing.
2. **Isolate.** Narrow to one engine/module. Check recent commits (`git log`)
   and the boundary inputs (API request/response, hook events). Bisect by
   disabling suspects, never by guessing.
3. **Hypothesise & test.** State one falsifiable hypothesis, test it with the
   smallest probe (one curl, one unit test, one console log). If it fails,
   gather more evidence — do not stack fixes.
4. **Fix the cause, then verify the original symptom.** Add/extend a
   regression test where the layer allows (engines, API), re-run the probe,
   then run the full suite (see `verification-before-completion`).

## CareSim specifics
- Distinguish layers: browser speech errors originate in the browser/OS
  (e.g. Chrome `network` = its online speech service unreachable), not Gemini.
- A 503 from `/api/chat` is an expected recoverable path — check server log
  (`Gemini generation failed: ...`) for the upstream reason before touching UI.
- Never suppress a warning to make checks green; fix the actual bug.
