---
name: Verification Before Completion
description: Use before claiming any CareSim work is complete, fixed, passing, or deployed. Requires running the proving command fresh and reporting its actual output.
license: MIT (adapted; see SKILLS_REFERENCE.md)
---

# Verification Before Completion (CareSim adaptation)

Core rule: **evidence before claims, always.** No completion claims without
fresh verification output in this session.

## The gate
1. IDENTIFY the command that proves the claim.
2. RUN the full command fresh (not a remembered earlier run).
3. READ full output; check exit code and failure counts.
4. VERIFY the output confirms the claim; if not, report actual status.
5. ONLY THEN claim it — with the evidence quoted.

| Claim | Requires | Not sufficient |
|---|---|---|
| Tests pass | `npm test` output: 0 failures | "should pass", previous run |
| Lint/types clean | `npm run lint` + `npm run typecheck` exit 0 | Build passing alone |
| Build succeeds | `npm run build` exit 0 | tsc passing |
| Bug fixed | Original symptom re-tested | Code changed, assumed fixed |
| Deployed | Live URL probed (health, chat, escalation) | `vercel` exit 0 alone |

## CareSim standard sequence (full)
```bash
npm run typecheck && npm run lint && npm test && npm run build
npm run test:e2e   # Playwright; note: dev server must use localhost (127.0.0.1 breaks hydration on Next 16)
```
Production claims additionally require curl/browser checks against the live
URL. Report with explicit PASS / FAIL / BLOCKED / NOT TESTED per item.
