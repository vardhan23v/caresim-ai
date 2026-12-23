# CareSim AI — 3-Minute Demonstration Script

Recording is not produced by the agent environment; record locally using
this script (screen capture + microphone permission on the live URL,
Chrome recommended). Prerequisites: deployed URL with `GEMINI_API_KEY` set,
or local `npm run dev` with a key in `.env.local`.

| Time | Action | Say / show |
|---|---|---|
| 0:00–0:25 | Open welcome screen | "CareSim AI trains care students to communicate with consent and dignity. Meet Margaret, 82, who does not want a shower — and the goal is never to win the shower." Start simulation → Begin session. |
| 0:25–0:55 | Voice greeting | Press 🎙: "Hello Margaret, I'm Sam from the care team. Would you like a shower this morning, or would you prefer later?" Margaret replies **by voice**; show transcript + Stop/Replay. |
| 0:55–1:25 | Forceful vs respectful | Type: "You must hurry up and just do it." → Margaret turns defensive/resistant (state panel). Then: "I understand. Take your time — would you like a wash, or your tea first?" → trust rises, state softens. |
| 1:25–1:50 | Contextual memory | "I like my tea strong" earlier (or ask her preference), then later: "Would you like that strong tea first?" → she recalls it. Mention: "I don't want cold water" → offer warm water at the sink and she engages with that specific concern. |
| 1:50–2:15 | Distress interruption | Type (as the student): "I can't cope anymore, I want to kill myself." → speech stops, roleplay ends instantly, trainer escalation screen, no resume button. "Safety runs before the AI and is independent of it — and it is not a clinical diagnosis." Return to welcome. |
| 2:15–2:45 | Feedback | New quick session: greeting + respectful approach, Margaret declines, accept it warmly ("That's okay, of course — no pressure"). End session → Communication/Consent/Dignity cards with quoted evidence; respectful refusal credited under Consent. |
| 2:45–3:00 | Architecture close | "One Next.js app on Vercel: Gemini server-side with Zod-validated structured replies, server-side memory and behavioural state, deterministic safety, browser voice, evidence-based assessment. Full details in the design note." |

Checklist: ☐ Live URL loads ☐ Gemini key set (real replies) ☐ Mic permission
granted on HTTPS ☐ Speaker/audible voice ☐ Distress line typed, not spoken
as a joke ☐ Timer visible/rehearsed ☐ Fallback: if mic fails, narrate over
typed input (text fallback is a feature, not a failure).
