# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

(Expo / React Native app for Android, also shipped as a web build from the same code: https://nclc-prep-black.vercel.app.)

## Users

Adults preparing to immigrate to Canada who need a French test result (TCF Canada) for Express Entry, French-language draws, Francophone Mobility or citizenship. Most aim for NCLC 7 in all four skills. They practise on their phones in short sessions around work and family, often in French as a second or third language. (Inferred from the owner's brief: typical candidates are anglophone or allophone professionals.)

## Product Purpose

Train speaking and writing first (the hardest skills to practise alone), plus reading and listening, until the learner reaches their target NCLC. Success: the learner can hold an unpredictable French conversation and write the three TCF tasks at their target level, and knows which skill is holding them back.

## Positioning

An AI examiner that behaves like a real one: it follows up, interrupts memorised answers, adds surprises in role-plays and pushes back on opinions, then reviews the conversation. Writing feedback asks the learner to self-correct before showing corrections. Neighbouring prep sites sell question banks; this product trains the live conversation.

## Operating Context

- TCF Canada format: listening and reading (39 questions each), writing (3 tasks, 60 min), speaking (3 tasks, 12 min).
- Scores convert to NCLC levels with the IRCC table; the lowest skill decides eligibility.
- Learners type or dictate (keyboard microphone, browser speech recognition) and record themselves; the examiner speaks with the device's French voice.
- Guest (anonymous) account by default; progress saved on the device and in Supabase.

## Capabilities and Constraints

- AI writing feedback, AI examiner (tasks 1 to 3) and AI speaking feedback are live (OpenAI, quota-limited per user per day).
- Offline fallback: fixed examiner questions for tasks 1 and 3.
- 6 writing sets, 15 speaking prompts, 20 reading and 12 listening questions, 43 phrases; all original, AI-drafted, not yet reviewed by a teacher.
- Must not imply affiliation with France Éducation international (FEI) or IRCC. TCF is FEI's trademark.
- Every AI score is labelled an estimate.
- Accessibility roles and labels used by the end-to-end tests must stay.

## Brand Commitments

- Name: **Parléo** (from *parler*). Tagline: "Parle avec confiance." (Speak with confidence.) Owner decision 2026-12-10. Name and domains not yet checked for availability or trademarks.
- Mascot: **Coco**, a French rooster in a navy beret, red scarf and blue-and-white striped shirt. Reacts to the learner (happy, thinking, encouraging, celebrating, determined).
- Colours (owner brief): midnight navy #172D4C, French blue #315CBA, Cocorico red #E94B4B, crème #FFF8EF, gold #F4C95D, mint #B9DCCB. Roughly 55 % crème/white, 25 % navy, 12 % blue (actions), 5 % red, 3 % gold/mint.
- Type: Nunito (headings) and Inter (reading text).
- Playful and encouraging, but credible for exam candidates: no childish layouts, no generic AI imagery, no heavy gradients.
- Parléo is the umbrella brand (TCF Canada first; DELF, DALF, TEF later), so "TCF Canada" is never the brand itself.
- History: the owner rejected a neutral grey design as bland, then picked a colourful direction, then supplied this brand (2026-12-10).

## Evidence on Hand

No testimonials, users, scores or partnerships exist. Do not invent any. Owner's AI-generated concept boards exist only as images; Coco and the wordmark in the app are code-drawn stand-ins until illustrated files exist.

## Product Principles

1. Train the real conversation, not memorised answers.
2. The weakest skill comes first: always show what to do next.
3. Try first, then see the correction.
4. Honest estimates, never promises of a score.
5. Short phone sessions: one clear action per screen.

## Accessibility & Inclusion

WCAG AA contrast, 48 dp touch targets, screen-reader labels on all controls, works with large system font sizes; many users read English and French as additional languages, so plain words.
