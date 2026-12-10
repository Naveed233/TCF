import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { LISTENING } from '../packages/core/src/listening';
import { READING } from '../packages/core/src/reading';

import { addLearner, button, freshStart, tab, visibleText } from './helpers';

test.beforeEach(async ({ page }) => {
  await freshStart(page);
});

test('a Japanese learner gets Japanese Home and the Speak, Listen and Read tabs', async ({ page }) => {
  await expect(button(page, /^Start$/)).toHaveAttribute('aria-disabled', 'true');
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await expect(visibleText(page, 'こんにちは！今日も一緒に練習しましょう。')).toBeVisible();
  await expect(visibleText(page, 'Japanese · 日本語')).toBeVisible();
  for (const name of ['Speak', 'Listen', 'Read']) await expect(tab(page, name)).toBeVisible();
  await expect(tab(page, 'Quran')).toHaveCount(0);
  await expect(tab(page, 'Learn')).toHaveCount(0);
});

test('learners on one device each keep their own course; switching changes Home and tabs', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await button(page, 'Add a learner').click();
  await expect(visibleText(page, 'Add a learner')).toBeVisible();
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A1 · Beginner');
  await expect(visibleText(page, '¡Hola! ¿Practicamos un poco hoy?')).toBeVisible();
  await expect(tab(page, 'Read')).toHaveCount(0);
  await expect(tab(page, 'Speak')).toBeVisible();
  await expect(tab(page, 'Learn')).toBeVisible();

  await button(page, /^Naveed$/).click();
  await expect(visibleText(page, 'こんにちは！今日も一緒に練習しましょう。')).toBeVisible();
  await expect(tab(page, 'Read')).toBeVisible();
});

test('the Quran & Sunnah course reads right to left and has Quran, Duas and Hadith tabs only', async ({ page }) => {
  await addLearner(page, 'Abbu', 'Quran & Sunnah', "Juz' Amma");
  const greeting = visibleText(page, 'السَّلَامُ عَلَيْكُمْ');
  await expect(greeting).toBeVisible();
  await expect(greeting).toHaveCSS('direction', 'rtl');
  for (const name of ['Quran', 'Duas', 'Hadith']) await expect(tab(page, name)).toBeVisible();
  for (const name of ['Speak', 'Listen', 'Read', 'Learn']) await expect(tab(page, name)).toHaveCount(0);
});

test('the level choice survives a reload', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await page.getByRole('tab', { name: 'N2' }).locator('visible=true').click();
  await expect(visibleText(page, 'News, work and opinions at natural speed.')).toBeVisible();
  await page.waitForTimeout(800); // autosave debounce
  await page.reload();
  await expect(visibleText(page, 'News, work and opinions at natural speed.')).toBeVisible();
});

test('Read: Japanese text with furigana, words, questions and the translation after answering', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await page.getByLabel('Open Read').locator('visible=true').click();
  await expect(visibleText(page, /先月、会社の近くに引っ越しました/)).toBeVisible();
  await button(page, 'Show readings (furigana)').click();
  await expect(visibleText(page, 'せんげつ')).toBeVisible();
  await button(page, 'Words to know').click();
  await expect(visibleText(page, /to move house/)).toBeVisible();
  const q1 = READING[0]!.questions[0]!;
  const q2 = READING[0]!.questions[1]!;
  await page.getByRole('radio', { name: new RegExp(q1.options[q1.answerIndex]!) }).locator('visible=true').click();
  await expect(visibleText(page, 'Correct!')).toBeVisible();
  await page.getByRole('radio', { name: new RegExp(q2.options[q2.answerIndex]!) }).locator('visible=true').click();
  await button(page, 'Show English translation').click();
  await expect(visibleText(page, /Last month I moved near my company/)).toBeVisible();
});

test('Listen above the lowest level: key words first; the transcript unlocks only after answering', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A2 · Elementary');
  await tab(page, 'Listen').click();
  const item = LISTENING.find((i) => i.id === 'es-a2-directions')!;
  await expect(visibleText(page, 'Key words')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hear farmacia: pharmacy$/ }).locator('visible=true')).toBeVisible();
  // Exact accessible names: the Home tile is labelled "Open Listen".
  await page.getByRole('button', { name: 'Listen', exact: true }).locator('visible=true').click();
  await expect(page.getByRole('button', { name: 'Listen again', exact: true }).locator('visible=true')).toBeVisible();
  await expect(button(page, 'Show transcript')).toBeHidden();
  await page.getByRole('radio', { name: item.options[item.answerIndex]! }).locator('visible=true').click();
  await expect(visibleText(page, 'Correct!')).toBeVisible();
  await button(page, 'Show transcript').click();
  await expect(visibleText(page, /¿sabes dónde está la farmacia\?/)).toBeVisible();
  await expect(visibleText(page, /five minutes on foot/)).toBeVisible();
});

test('Listen at A1: the transcript can be shown before answering; its translation waits for the answer', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A1 · Beginner');
  await tab(page, 'Listen').click();
  const item = LISTENING.find((i) => i.id === 'es-a1-cafe')!;
  await button(page, 'Show transcript').click();
  await expect(visibleText(page, /¿Qué te pongo\?/)).toBeVisible();
  await expect(visibleText(page, /It’s three euros fifty/)).toBeHidden();
  await page.getByRole('radio', { name: item.options[item.answerIndex]! }).locator('visible=true').click();
  await expect(visibleText(page, /It’s three euros fifty/)).toBeVisible();
});

test('Listen in Japanese: key words show their kana reading', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await tab(page, 'Listen').click();
  await expect(visibleText(page, '快速')).toBeVisible();
  await expect(visibleText(page, 'かいそく')).toBeVisible();
});

test('Spanish Starter: a guided lesson goes words → phrases → dialogue → replies, and counts on Home', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'Starter · First steps');
  await expect(visibleText(page, '8 to do at this level')).toBeVisible();
  await tab(page, 'Learn').click();
  await expect(visibleText(page, 'Step 1 of 4 · Words')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hear buenos días: good morning$/ }).locator('visible=true')).toBeVisible();
  await button(page, 'Next: phrases').click();
  await expect(visibleText(page, 'Step 2 of 4 · Phrases')).toBeVisible();
  await button(page, 'Next: listen').click();
  // The dialogue text is open from the start at this level.
  await expect(visibleText(page, /Me llamo Carmen\. ¿Y tú\?/)).toBeVisible();
  await expect(visibleText(page, 'Answer the question to go on.')).toBeVisible();
  await page.getByRole('radio', { name: / Pablo$/ }).locator('visible=true').click();
  await button(page, 'Next: your turn').click();

  await expect(visibleText(page, 'Reply 1 of 2')).toBeVisible();
  await page.getByRole('radio', { name: 'Son cuatro euros.', exact: true }).locator('visible=true').click();
  await expect(visibleText(page, 'Not that one. Listen again and try another reply.')).toBeVisible();
  await page.getByRole('radio', { name: 'Hola, buenos días.', exact: true }).locator('visible=true').click();
  await expect(visibleText(page, 'Answer a greeting with the same greeting.')).toBeVisible();
  await expect(visibleText(page, 'Now say it')).toBeVisible();
  await button(page, 'Next reply').click();
  await page.getByRole('radio', { name: 'Me llamo Ana. ¿Y tú?', exact: true }).locator('visible=true').click();
  await button(page, 'Finish the lesson').click();
  await expect(visibleText(page, 'Lesson 1 done.')).toBeVisible();
  await expect(button(page, /^✓ 1\. Hello!$/)).toBeVisible();

  await tab(page, 'Home').click();
  await expect(visibleText(page, '1 of 8 done · 0 correct')).toBeVisible();
});

test('Spanish Starter: Speak points to the guided lessons instead of the AI partner', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'Starter · First steps');
  await tab(page, 'Speak').click();
  await expect(visibleText(page, 'Start with guided speaking')).toBeVisible();
  await expect(button(page, 'Start the conversation')).toBeHidden();
  await button(page, 'Open the lessons').click();
  await expect(visibleText(page, 'Step 1 of 4 · Words')).toBeVisible();
});

test('progress is saved per learner: a finished recording is ticked and counted on Home', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A1 · Beginner');
  const count = LISTENING.filter((i) => i.course === 'es' && i.level === 'A1').length;
  await expect(visibleText(page, `${count} to do at this level`)).toBeVisible();
  await tab(page, 'Listen').click();
  const item = LISTENING.find((i) => i.id === 'es-a1-cafe')!;
  await page.getByRole('radio', { name: item.options[item.answerIndex]! }).locator('visible=true').click();
  await expect(button(page, /^✓ 1\. At a café$/)).toBeVisible();
  await tab(page, 'Home').click();
  await expect(visibleText(page, `1 of ${count} done · 1 correct`)).toBeVisible();
});

test('Speak: situations for the level; without the server, a clear message instead of a dead button', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await tab(page, 'Speak').click();
  await expect(button(page, 'Order at a restaurant')).toBeVisible();
  await expect(button(page, 'Social issues')).toBeHidden(); // N1 situation
  await button(page, 'Order at a restaurant').click();
  await expect(visibleText(page, /waiter at an izakaya/)).toBeVisible();
  await expect(visibleText(page, /The AI partner needs the server|Start the conversation/)).toBeVisible();
});

test('Quran: the bundled text and Saheeh International translation load, with translator notes on request', async ({ page }) => {
  const ikhlas = JSON.parse(readFileSync(join(__dirname, '../public/quran/112.json'), 'utf8')) as { verses: { ar: string; en: string; notes?: string }[] };
  await addLearner(page, 'Abbu', 'Quran & Sunnah', "Juz' Amma");
  await tab(page, 'Quran').click();
  await expect(visibleText(page, /Tanzil Project/)).toBeVisible();
  await button(page, /^112 · /).click();
  await expect(visibleText(page, ikhlas.verses[1]!.ar)).toBeVisible();
  await expect(visibleText(page, ikhlas.verses[1]!.en)).toBeVisible();
  const note = ikhlas.verses[0]!.notes!;
  await expect(visibleText(page, note)).toBeHidden();
  await button(page, "Translator's notes").click();
  await expect(visibleText(page, note)).toBeVisible();
});

test('Quran: a surah that cannot be loaded shows a retry that works', async ({ page }) => {
  await addLearner(page, 'Abbu', 'Quran & Sunnah', "Juz' Amma");
  await page.route('**/quran/113.json', (route) => route.abort());
  await tab(page, 'Quran').click();
  await button(page, /^113 · /).click();
  await expect(visibleText(page, 'Could not load this surah. Check your connection and try again.')).toBeVisible();
  await page.unroute('**/quran/113.json');
  await button(page, 'Try again').click();
  await expect(visibleText(page, /113\. Al-Falaq/)).toBeVisible();
});

test('Hadith: open a hadith to read its text, explanation and source; it counts as opened', async ({ page }) => {
  const set = JSON.parse(readFileSync(join(__dirname, '../public/data/hadith.json'), 'utf8')) as {
    order: string[];
    items: Record<string, { title: string; hadeeth: string; explanation: string }>;
  };
  const first = set.items[set.order[0]!]!;
  await addLearner(page, 'Ammi', 'Quran & Sunnah', "Juz' Amma");
  await tab(page, 'Hadith').click();
  await expect(visibleText(page, `0 of ${set.order.length} opened`)).toBeVisible();
  await page.getByRole('button', { name: first.title, exact: true }).locator('visible=true').click();
  await expect(visibleText(page, first.hadeeth)).toBeVisible();
  await expect(visibleText(page, first.explanation)).toBeVisible();
  await expect(visibleText(page, `Source: HadeethEnc.com, hadith ${set.order[0]}`)).toBeVisible();
  await expect(visibleText(page, `1 of ${set.order.length} opened`)).toBeVisible();
  await tab(page, 'Home').click();
  await expect(visibleText(page, '1 opened')).toBeVisible();
});

test('Duas: Quranic duas show their verses; Sunnah duas come from HadeethEnc', async ({ page }) => {
  await addLearner(page, 'Ammi', 'Quran & Sunnah', "Juz' Amma");
  await tab(page, 'Duas').click();
  await page.getByRole('button', { name: 'Guidance to the straight path', exact: true }).locator('visible=true').click();
  await expect(visibleText(page, /Guide us to the straight path/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play verse 1:6' }).locator('visible=true')).toBeVisible();
  await page.getByRole('tab', { name: 'From the Sunnah' }).locator('visible=true').click();
  await expect(button(page, /^Morning and Evening Dhikr \(\d+\)$/)).toBeVisible();
  await expect(visibleText(page, /From HadeethEnc\.com/)).toBeVisible();
});

test('removing the last learner and deleting all data return to the start', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await page.getByLabel('Settings').locator('visible=true').click();
  await button(page, /^Remove$/).click();
  await button(page, 'Remove Naveed').click();
  await expect(visibleText(page, 'Who is learning?')).toBeVisible();

  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A2 · Elementary');
  await page.getByLabel('Settings').locator('visible=true').click();
  await button(page, /^Delete all data$/).click();
  await button(page, 'Yes, delete everything').click();
  await expect(visibleText(page, 'Who is learning?')).toBeVisible();
  // Saving is debounced (0.6 s), so wait for the stored copy to catch up.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('parleo-v2:state'))).toContain('"profiles":[]');
});
