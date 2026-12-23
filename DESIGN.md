# CareSim AI – DESIGN.md (v1.0)

Premium, professional elderly-care training application: calm, welcoming,
accessible, trustworthy. Not a generic chatbot or developer dashboard.

## Visual identity
Warm ivory, muted sage/teal, deep navy-ink text, white cards, subtle borders,
soft shadows, restrained rounding. Tokens: Background `#F8F7F2`, Surface
`#FFFFFF`, Primary `#477C70`, Secondary `#DCE9E2`, Text `#24332F`, Muted
(may be darkened slightly for AA contrast), Warning `#D49A48`, Danger
`#BD5C54`, Border `#E6E8E1`. No excessive gradients/neon/animations.

## Typography
Clean sans-serif; large headings, clear section headings, comfortable body,
smaller muted metadata; consistent weights/spacing/line-height.

## Five screens
1. **Welcome** — branding, headline, description, Margaret intro, learning
   objectives, Start CTA.
2. **Scenario introduction** — Margaret's background, reluctance to shower,
   objectives, communication guidance, consent/dignity reminders, Begin CTA.
3. **Live conversation** — Margaret portrait/name/status, transcript, student
   and Margaret messages, mic control, text fallback, listening/processing/
   speaking indicators, replay, End session. Two-panel desktop, stacked mobile.
   Voice indicators must reflect actual state.
4. **Trainer escalation** — calm alert, roleplay stopped, contact trainer,
   no dialogue, no auto-resume.
5. **Feedback report** — Communication/Consent/Dignity assessments with
   transcript evidence, strengths, suggestions, recommended practice, return
   action. Real scores only; respecting refusal is positive.

## Interaction states
Idle, listening, processing, speaking, error, escalation, completed.
Text interaction when speech recognition unavailable; allow interrupting
Margaret's speech; transcript always visible.

## Feedback components
ScoreCard, AssessmentCategory, EvidenceCard, ImprovementTips, OverallSummary.
No score without evidence.

## Accessibility & responsive
Keyboard nav, visible focus, semantic HTML, labels, contrast, readable sizes,
transcript, clear errors; never status by colour alone. Desktop two-panel,
tablet reduced spacing, mobile stacked/full-width controls, no h-overflow.

## Animation
Minimal: mic pulse, subtle speaking indicator, loading, smooth transitions.
Respect reduced-motion preferences.

## Reusable components
Button, Card, Badge, Avatar, MessageBubble, VoiceControl, StatusIndicator,
ScoreCard, FeedbackSection, AlertPanel.

## Quality
Every control works; no decorative/fake functionality; no placeholder scores
in production assessment; no broken images; no console errors in normal flows;
loading/error/empty states on all screens.
