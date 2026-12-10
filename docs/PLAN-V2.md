# V2 plan: Parléo Family (private, never released)

Branch `claude/app-v2`, copied from V1 (`claude/v1-final`, commit 44ce2d7). V1 stays live and untouched.

## Owner decisions (2026-12-10)
| | Decision |
|---|---|
| Learners | Owner: Japanese · owner's wife: Spanish · owner's parents: Quranic / Classical Arabic |
| Menus and explanations | English for everyone |
| Goals | Everyday conversation, an exam, reading and writing; everyone starts as a complete beginner |
| Hosting | Separate Supabase project and separate Vercel site; V1's backend is never touched |

## Courses
| Course | Path | Exam target | Notes |
|---|---|---|---|
| Japanese | Hiragana → katakana → JLPT N5 words and grammar → listening → conversation with the AI partner (polite form) → first kanji | JLPT N5 | Japanese font needed |
| Spanish | A1 basics → listening → conversation with the AI partner → writing with AI feedback (reuses V1's writing pipeline) | DELE A1 | Spain or Latin America: owner to choose |
| Quranic Arabic | Letters and their forms → vowel marks (harakat) → reading words → short surahs (Juz' Amma) with word-by-word meanings → common Quranic vocabulary and simple grammar for understanding | none (no standard exam exists) | No conversation track: Classical Arabic is not spoken day to day |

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
| 1 | Japanese: kana trainer, N5 starter (words, grammar, listening, AI conversation) | 2–3 |
| 2 | Spanish: A1 starter, reusing phase 1 | 1–2 |
| 3 | Quranic Arabic: letters and harakat trainer, Juz' Amma reader with meanings and human recitation | 2–3, plus review |

## Needed from the owner
- Create a new free Supabase project for V2 and add `OPENAI_API_KEY` to its Edge Function secrets.
- Spanish variety: Spain or Latin America.
- Who will check the Quranic course.
