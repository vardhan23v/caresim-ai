---
name: UI/UX Review
description: Use when building, reviewing, or fixing any CareSim interface. Applies prioritised UX checks (accessibility first) while preserving the DESIGN.md visual system exactly.
license: MIT (adapted; see SKILLS_REFERENCE.md)
---

# UI/UX Review (CareSim adaptation)

`DESIGN.md` governs visuals (warm ivory, sage/teal, navy ink, tokens in
`src/app/globals.css`). This skill adds review order and measurable checks —
it never overrides DESIGN.md with generic styles, palettes, or frameworks.

## Priority checks
1. **Accessibility (critical):** text contrast ≥4.5:1; visible focus
   indicators; keyboard operability; aria labels on icon-only controls;
   status never colour-only (dot + text); `role="status"`/`alert` where apt;
   focus moves to the new screen on navigation.
2. **Touch & interaction (critical):** targets ≥44×44px; spacing ≥8px;
   loading/processing feedback always visible; speech stop always reachable.
3. **Performance:** no layout shift from late content; images only if real
   (no broken assets); transcript scroll region capped.
4. **Style consistency:** DESIGN.md tokens only (no raw hex in components);
   icons as text/SVG — never emoji-as-icon; one visual voice.
5. **Responsive:** mobile-first stacking, no horizontal overflow at 375px
   (Playwright checks this), full-width controls on small screens.
6. **Typography/forms:** base ≥16px readable body, line-height ≥1.5,
   visible labels (not placeholder-only), errors near the field + summary.

## Honesty rules (project-critical)
- Every visible control must work or be disabled with an adjacent reason.
- Voice indicators must reflect actual browser state (from hook events).
- No placeholder describes itself as working AI; no static example scores.
- Respect `prefers-reduced-motion` for pulse/loading animations.

Verify with `npm run test:e2e` (includes mobile overflow + journey checks)
and a keyboard-only pass through all five screens.
