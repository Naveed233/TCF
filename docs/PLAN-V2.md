# V2 plan: Parléo Family (private, never released)

Branch `claude/app-v2`, copied from V1 (`claude/v1-final`, commit 44ce2d7). V1 stays live and untouched.

## Owner decisions (2026-12-10)
| | Decision |
|---|---|
| Learners | Owner: Japanese · owner's wife: Spanish · owner's parents: Quranic / Classical Arabic |
| Menus and explanations | English for everyone |
| Goals (updated) | Japanese: from JLPT N3 upward, speaking, listening and reading (kana already known). Spanish (Spain): basic to intermediate, speaking and listening. Quranic Arabic: learning the Quran and understanding its meaning |
| Hosting | Separate Supabase project and separate Vercel site; V1's backend is never touched |

## Courses
| Course | Path | Exam target | Notes |
|---|---|---|---|
| Japanese | JLPT N3 → N2 → N1: graded reading passages with furigana on tap and word glosses, listening dialogues (natural voices), conversation with the AI partner at the learner's level, review of missed words and grammar | JLPT N3, then N2, N1 | No kana trainer (owner reads kana); Japanese font needed |
| Spanish (Spain) | A1 → B2: listening dialogues in Castilian Spanish (natural voices), conversation with the AI partner (tú/vosotros, Spain vocabulary), short speaking tasks with feedback | DELE A2–B2 optional | Speaking and listening first; little writing |
| Quran & Sunnah (was "Quranic Arabic") | Owner decision 2026-12-10: understanding meaning, not learning to speak Arabic. Surahs (Juz' Amma, then 1–77) with translation, translator's notes, word-by-word meaning and recitation; duas from the Quran and the Sunnah; 84 hadith with explanation and lessons | none | No conversation, vocabulary or grammar track |

### Sources for the Quran & Sunnah course (checked 2026-12-10)
| Need | Source | Terms |
|---|---|---|
| Arabic text (Uthmani) | Tanzil, via the unchanged snapshot in github.com/risan/quran-json (checksum-verified), bundled | CC BY 3.0, verbatim only, attribution |
| English meaning + translator's notes | Saheeh International from QuranEnc.com (english_saheeh v1.1.2), same snapshot repo, bundled | QuranEnc: unchanged, credit publisher, keep version |
| Hadith and Prophetic duas, with explanation and lessons | HadeethEnc.com official API (84 hadith, 64 duas), stored unchanged in public/data | IslamHouse/HadeethEnc policy: unchanged, cite source |
| Quranic duas | 36 verse references in src/lib/islamic.ts; text from the bundled Quran; tests check each reference | as above |
| Word-by-word meaning | Quran.com public API (runtime) | public API |
| Recitation audio (human reciter) | Mishary Alafasy, cdn.islamic.network (linked, not copied) | streamed, not redistributed |

### Rules for Quranic content (non-negotiable)
- Quran text only from an authoritative digital edition (Tanzil, Uthmani script), copied verbatim with its required attribution. Never AI-generated, never edited.
- Recitation only from human reciters whose recordings carry a usable licence. Never an AI voice.
- Meanings only from a public-domain or properly licensed translation.
- Someone knowledgeable checks the course before the owner's parents use it.

## What changes in the code
1. **Course model:** content per course (`content/courses/{ja,es,ar-quran}/`), levels per course (JLPT N5…, CEFR A1…, Quran stages), each person picks a course at onboarding, skills switched on per course.
2. **Core:** NCLC and TCF logic replaced by course levels; TCF content removed from this branch.
3. **Fonts and text direction:** Noto Sans JP (subset for the web), Amiri Quran (SIL OFL) for Quran text; Arabic text blocks right-to-left, the English interface stays left-to-right.
4. **AI:** conversation partner per language, writing feedback per language, natural voices for Japanese and Spanish listening. OpenAI's speech models shut down on 6 Jan 2027: generate clips before then and plan a replacement.
5. **Backend:** new Supabase project and Vercel site; a family access code so strangers with the link cannot spend the AI budget.

## Phases (estimates in working sessions of Claude's time)
| Phase | Scope | Estimate |
|---|---|---|
| 0 | New backend, course model, per-person course choice, access code | 1–2 |
| 1 | Japanese N3: reading with furigana and glosses, listening, AI conversation, review | 2–3 |
| 2 | Spanish (Spain) A1–B2: listening and AI conversation, reusing phase 1 | 1–2 |
| 3 | Quranic Arabic: surah reader (Tanzil text, word-by-word meanings, translation, human recitation), Quranic vocabulary review | 2–3, plus review |

## Needed from the owner
- Done: new Supabase project for V2. Still: connect GitHub (production branch `claude/app-v2`), add `OPENAI_API_KEY`, turn on anonymous sign-ins, send the project URL and publishable key.
- Done: Spanish from Spain.
- Who will check the Quranic course (sources above are established, but a person should still check the app).

## Status (2026-12-10)
- Live (private link): https://maqbool-language.vercel.app · Vercel project `maqbool-language` · Supabase `risxokbaybmvbkehwezq`.
- Done: learner profiles, course picker, course Home and tabs, neutral brand; Read (Japanese N3–N1 with furigana);
  Listen (Japanese and Spain-Spanish dialogues with natural voices, key words before listening, text before answering at
  the lowest levels: Japanese N3, Spanish Starter and A1); Speak (AI partner with corrections, live); Quran reader
  (Tanzil text, Saheeh International, Alafasy recitation, word-by-word from Quran.com, fetched at runtime).
- Spanish Starter (owner request: A1 was too hard): a level before A1 with 8 guided lessons. Each lesson: key words →
  phrases → a short dialogue with its text → guided replies (choose the reply, then say it; browser speech recognition
  checks it). Speak at Starter points to the lessons; the AI partner starts at A1.
- Server update needed for the Starter dialogues' natural voices: redeploy `listening-audio` and `partner-turn`
  (both carry the course and listening data). Until then the device voice reads them.
- Quran & Sunnah (2026-12-10): Quran text and translation ship with the site (no outside service needed to read);
  tabs Quran, Duas and Hadith. Verified in a browser here: text, notes, word-by-word (Quran.com) and recitation.
  Learners saved at a removed level keep their progress and move to the course's first level.
