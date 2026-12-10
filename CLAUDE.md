# CLAUDE.md: TCF Canada prep app

## V2 branch (claude/app-v2): read first
This branch is V2, a private family app that is never released: Japanese (owner), Spanish (owner's
wife), Quranic/Classical Arabic (owner's parents), English interface. Plan: docs/PLAN-V2.md.
Never deploy this branch to V1's Vercel project or Supabase project (V1 is live). Quran text and
recitation come only from authoritative human sources, never from AI (see the plan).

## What this is
Expo (React Native + TypeScript) app for Android and web. It teaches French up to a learner's
target NCLC level and prepares them for TCF Canada.
Backend: Supabase project `wytihrooxdvqqexuezns` (org "French practice (TCF)"):
Auth (anonymous-first), Postgres + RLS, Storage, Edge Functions (AI grading, word lookup).
Unofficial practice. "TCF" is a trademark of France Éducation international (FEI).
Not affiliated with FEI or IRCC.

## How we work
- The owner implements; Claude guides as a senior engineer. Claude edits files only when the
  current request explicitly asks for it. Otherwise: exact file, code and command instructions,
  one safe change at a time, then wait for the result.
- Before any fix, show: the bug, where it is, why it happens, correct behaviour, safest fix.
- Label conclusions VERIFIED / INFERRED / NOT VERIFIED / BLOCKED. Never claim a command, test,
  build, query or API call ran unless it ran in this session.
- End implementation work with an evidence table: Claim | Evidence | Status.
- Never weaken tests: no deleting failing tests, removing assertions, .skip/.only, broad mocks,
  or changing expected values to match a bug.
- Surgical changes; match existing style; no speculative abstractions or features.

## Commands
- `npm run lint` · `npm run typecheck` · `npm test` (Jest: core + app)
- `npm run test:db` (migrations + RLS on PGlite) · `npm run test:functions` · `npm run check:functions` (Deno)
- `npm run validate:content` · `npm run sync:functions` (copy shared files into Edge Functions)
- `npm run export:web` (web build to dist/) · `npm run web` / `npm start` (dev)
- Not set up yet: e2e suite in the repo, EAS Android build.

## Layout
- src/app/             Expo Router screens (src/components, src/lib for the rest)
- packages/core/       Pure TS: Zod schemas, exam blueprint, task specs, score→NCLC, FSRS
                       wrapper. No React, no I/O. Fully unit-tested.
- supabase/migrations/ All schema + RLS changes. Never change the DB in the dashboard
                       without a migration.
- supabase/functions/  grade-writing, grade-speaking, lookup-word
- content/             JSON source of truth: items + reference data; seeded by script
- scripts/             generate-items, validate-content, crosscheck-items, seed

## Rules
### Content & licensing
- Never scrape or copy questions, model answers, audio, text or designs from prep sites,
  official FEI/CCI samples, or real-exam recalls ("sujets d'actualité", monthly "predictions").
- Every item has provenance, license, attribution, status (draft|reviewed|published),
  reviewed_by, reviewed_at.
- Licence allowlist: original, CC0, PD, CC-BY, CC-BY-SA, Licence-Ouverte-2.0, OGL-Canada-2.0.
  Validation fails on anything else. No NonCommercial licences in shipped content.
- Texts derived from CC BY-SA sources stay CC BY-SA and show attribution in-app.
- AI-drafted items stay `draft` until a human reviews them; the UI shows an "unreviewed" badge.
- Keep MIT notices for ported code in THIRD_PARTY_NOTICES.md. Rubric credit:
  "Adapted from Objectif NCLC, READ FRANCE SAS, CC BY 4.0, modified".

### Reference data
- Score tables, formats, timings and program rules live in content/reference/*.json with
  source_url, retrieved_at, effective_from/to, status (verified|secondary).
  Never hard-code thresholds in UI or logic.
- Boundary tests for every NCLC band. Overall NCLC = minimum of the four skills.

### AI
- The AI writes words; deterministic code makes decisions (score→NCLC, scheduling, unlocking).
- Model calls only in Edge Functions; API keys only in function secrets.
  Provider (owner decision 2026-12-10): OpenAI when OPENAI_API_KEY is set (model from OPENAI_MODEL,
  default gpt-6.2-sol); Claude claude-opus-5-5 only if just ANTHROPIC_API_KEY is set.
  Structured JSON output validated with Zod; refusals handled. Pin npm versions older than 24 h (Deno policy).
- Every AI score is labelled "estimate". Improved answers target the learner's level +1.
- Per-user daily quotas on every AI endpoint, anonymous users included.

### Security & privacy
- RLS on every table holding user data, with tests (user A cannot read user B).
- The publishable key may ship in the app. Secret/service-role keys never in the client or repo.
- Voice recordings: private bucket, deleted after the retention period; transcripts kept.
- In-app account deletion (Play Store requirement).

## Definition of done
lint · typecheck · unit tests · RLS tests · e2e (web) · build (web + Android) · runtime check
· evidence table. Anything less is PARTIALLY COMPLETE or BLOCKED.
