# Build plan (updated 2026-12-09)

**Live demo (offline build, no AI yet):** https://nclc-prep-black.vercel.app

**Focus: speaking (EO) and writing (EE).** Reading and listening stay small in v1.

## Build order
Status: ✅ done · 🔨 in progress · ⏳ next

0. ✅ **Setup**: Expo SDK 58 app (Android + web), Expo Router, Jest, ESLint, CLAUDE.md.
1. ✅ **Core logic** (`packages/core`): IRCC score → NCLC table, rubric, AI feedback format, spaced review, word count.
2. ✅ **Supabase** (written + tested locally; not deployed): tables + row-level security (users only see their own data), daily AI quotas, private bucket for recordings.
3. ✅ **Writing**: TCF tasks 1–3, timer, accent keys, word counter with target range, autosave, phrase bank, FR/EN prompt → AI feedback (errors quoted, try-again hint, improved answer one level up) → redo.
4. ✅ **Speaking**:
   - Task practice: prep timer → write → read aloud → from memory → record → feedback → redo.
   - **AI examiner** (turn-based): 3 profiles (Professional, Curious, Reserved), task 2 role-plays with fixed facts + surprise twists, examiner voice on device, conversation review afterwards.
5. ✅ **Reading + listening** (small): ~20 reading + ~12 listening questions across levels, explanations, mistake book.
6. ✅ **Progress**: NCLC estimate per skill, "next best action" = weakest skill, spaced review.
7. ✅ **Settings** (email upgrade still to do): anonymous account, email upgrade, delete account, "unofficial practice" notice.
8. Later: word lookup, full 39-question mocks, harder "pressure" examiners, Google sign-in, Play Store build.

## Rules that don't change
- The AI writes words. Code decides scores, timers, levels, when a conversation ends.
- Grading is the same for every examiner personality.
- AI scores are labelled "estimate". Not affiliated with FEI or IRCC.
- Original content only. No real-exam questions.

## Blocked until you provide
- OpenAI API key (`OPENAI_API_KEY` Edge Function secret, never in the app). Speech-to-text provider still undecided.
- Running `supabase db push` and `supabase functions deploy` from your machine.
