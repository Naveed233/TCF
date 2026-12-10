# Parléo

TCF Canada practice app for Android and web. Focus: **speaking and writing**, with an AI examiner and AI feedback.
Also small reading and listening practice.

Live demo: https://nclc-prep-black.vercel.app Unofficial: not affiliated with France Éducation international or IRCC.

## Run it
```bash
npm install
npm run web        # browser
npm start          # then scan the QR code with Expo Go (Android)
```

## Checks
| What | Command |
|---|---|
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit tests (core + app) | `npm test` |
| Database + RLS tests (PGlite) | `npm run test:db` |
| Edge Function tests (Deno) | `npm run test:functions` |
| Edge Function typecheck | `npm run check:functions` |
| Content validation | `npm run validate:content` |
| Web build | `npm run export:web` |

## What works without the server
- Writing editor (timer, accent keys, word counter, autosave, phrase bank)
- Offline examiner for speaking tasks 1 and 3 (fixed questions), solo speaking practice with recording
- Reading and listening practice, mistake review, progress

AI feedback, the AI examiner and task 2 role-plays need the Supabase backend below.

## Turn on the backend (your machine)
1. Supabase dashboard → Authentication → Sign In / Providers → enable **Anonymous sign-ins**.
2. Link and deploy:
```bash
npx supabase init
```
```bash
npx supabase link --project-ref wytihrooxdvqqexuezns
```
```bash
npx supabase db push --remote
```
Then add the secret `OPENAI_API_KEY` in Dashboard → Edge Functions → Secrets (optional: `OPENAI_MODEL`, default `gpt-6.2-sol`).
Optional `AI_GLOBAL_DAILY_LIMIT`: AI calls per day for all users together (default 500; `0` turns AI off).
```bash
npx supabase functions deploy grade-writing grade-speaking examiner-turn delete-account listening-audio
```
3. Copy `.env.example` to `.env.local`, add the publishable key (Dashboard → Project Settings → API keys), restart `npm run web`.

After changing `packages/core/src/feedback.ts`, `text.ts` or content files, run `npm run sync:functions` (a test fails if you forget).

## Layout
See `CLAUDE.md` and `docs/PLAN.md`.
