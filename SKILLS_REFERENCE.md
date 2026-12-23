# Skills Reference — sources, selection, adaptations

Curated from the owner's starred collection
(<https://github.com/vardhan23v/stardd-stuff->, README read in full).
Only methodologies that improve CareSim AI were adapted, as small
project-level OpenCode skills in `.opencode/skills/<id>/SKILL.md`
(format verified against https://opencode.ai/docs/skills/; all six IDs were
live-discovered by OpenCode in-session after creation).
No install scripts were run; no repository was copied wholesale.
All five priority repos are **MIT-licensed** (verified via GitHub API).

## Selected and adapted

| Project skill (`.opencode/skills/`) | Source repo | Actual skill files inspected | Extracted methodology → CareSim use |
|---|---|---|---|
| `systematic-debugging` | obra/superpowers | `skills/systematic-debugging/SKILL.md` | Root-cause phases (reproduce → isolate → hypothesise → fix+verify); "no fixes without investigation" → debugging workflow, incl. browser-vs-server fault separation (e.g. Chrome speech `network` errors) |
| `test-driven-development` | obra/superpowers (+ addyosmani/agent-skills) | `skills/test-driven-development/SKILL.md` (both repos) | Failing-test-first; adapted to this codebase's layers (Vitest engines, mocked-Gemini API integration, Playwright journeys) and the T01–T16 matrix |
| `verification-before-completion` | obra/superpowers | `skills/verification-before-completion/SKILL.md` | Evidence-before-claims gate (identify → run fresh → read output → verify) → the standard typecheck/lint/test/build/E2E sequence and PASS/FAIL/BLOCKED reporting |
| `spec-driven-development` | addyosmani/agent-skills + github/spec-kit | `skills/spec-driven-development/SKILL.md`; `templates/spec-template.md`, `plan-template.md`, `tasks-template.md` | P1/P2 user stories, independently testable slices, Given/When/Then acceptance, gated specify→plan→implement; mapped onto existing AGENTS/DESIGN/IMPLEMENTATION_PLAN docs and CareSim invariants |
| `security-and-hardening` | addyosmani/agent-skills | `skills/security-and-hardening/SKILL.md` | Threat-model-first (boundaries/assets/abuse cases), STRIDE-lite, always-do boundary controls → mapped to Gemini key handling, Zod validation, server-side sessions, rate limiting, no content logging |
| `ui-ux-review` | nextlevelbuilder/ui-ux-pro-max-skill | `.claude/skills/ui-ux-pro-max/SKILL.md` (+ `skill.json`) | Priority-ordered checks (accessibility → touch → performance → style → responsive → typography/forms) distilled; DESIGN.md tokens remain authoritative for visuals. Immediate application: 44px button targets, emoji-as-icon removed |
| — (reference only) | affaan-m/ECC | `skills/` directory listing (200+ skills), `.opencode/` (opencode.json, plugins, instructions) | ECC is **already installed globally** in this OpenCode environment (its skills appear in the available-skills list, e.g. `ai-regression-testing`, `agent-introspection-debugging`). Project copies would duplicate/conflict (later source wins), so ECC is referenced, not re-installed. Its security/memory guidance informed the security skill above |

## Rejected (with reasons)
- **Full plugin installs** (superpowers / ECC / agent-skills harness configs,
  hooks, `.claude-plugin` manifests): heavy, duplicate the already-present
  global ECC set, and risk conflicting instructions. Methodologies adapted
  instead — small, focused, CareSim-specific.
- **ui-ux-pro-max's Python search tool + data files** (`scripts/search.py`,
  80 styles/194 palettes): DESIGN.md already fixes CareSim's palette;
  importing generic palettes would fight the design direction. Rules only.
- **spec-kit CLI/toolkit** (Python package, `.specify` scaffolding):
  overkill for a single-repo project with existing spec docs; template
  *format* adopted, tooling rejected.
- **Everything else in the starred collection** (agent harnesses, model
  runtimes, scrapers, media tools…): irrelevant to this Next.js app or
  would add unjustified frameworks/dependencies.

## Compatibility notes
- OpenCode project skills: `.opencode/skills/<kebab-id>/SKILL.md` with
  `name` + `description` frontmatter (verified vs official docs, Dec 2026).
- Project sources take precedence over global ones for duplicate IDs —
  the six IDs chosen do not collide with the global ECC set.
- Skills are instructions only (no scripts bundled), so no execution risk.
- All adaptations are paraphrased/project-tailored, MIT attribution above;
  no verbatim bulk copying.

## Where each skill is used
- Debugging/verification: every bugfix (e.g. speech-network error fix).
- TDD/spec-driven: all future features (engines, API, journeys T01–T16).
- Security: API routes, session store, env handling (review checklist).
- UI/UX review: `src/app`, `src/components` — accessibility, touch targets,
  responsive and honesty rules; DESIGN.md governs appearance.
