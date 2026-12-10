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
});

test('learners on one device each keep their own course; switching changes Home and tabs', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await button(page, 'Add a learner').click();
  await expect(visibleText(page, 'Add a learner')).toBeVisible();
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A1 · Beginner');
  await expect(visibleText(page, '¡Hola! ¿Practicamos un poco hoy?')).toBeVisible();
  await expect(tab(page, 'Read')).toHaveCount(0);
  await expect(tab(page, 'Speak')).toBeVisible();

  await button(page, /^Naveed$/).click();
  await expect(visibleText(page, 'こんにちは！今日も一緒に練習しましょう。')).toBeVisible();
  await expect(tab(page, 'Read')).toBeVisible();
});

test('the Quran course reads right to left and has Quran and Listen, no Speak', async ({ page }) => {
  await addLearner(page, 'Abbu', 'Quranic Arabic', "Juz' Amma");
  const greeting = visibleText(page, 'السَّلَامُ عَلَيْكُمْ');
  await expect(greeting).toBeVisible();
  await expect(greeting).toHaveCSS('direction', 'rtl');
  await expect(tab(page, 'Quran')).toBeVisible();
  await expect(tab(page, 'Listen')).toBeVisible();
  await expect(tab(page, 'Speak')).toHaveCount(0);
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

test('Listen: play, answer, then the transcript and translation unlock (Spanish from Spain)', async ({ page }) => {
  await addLearner(page, 'Sara', 'Spanish (Spain)', 'A1 · Beginner');
  await tab(page, 'Listen').click();
  const item = LISTENING.find((i) => i.id === 'es-a1-cafe')!;
  // Exact accessible names: the Home tile is labelled "Open Listen".
  await page.getByRole('button', { name: 'Listen', exact: true }).locator('visible=true').click();
  await expect(page.getByRole('button', { name: 'Listen again', exact: true }).locator('visible=true')).toBeVisible();
  await expect(button(page, 'Show transcript')).toBeHidden();
  await page.getByRole('radio', { name: item.options[item.answerIndex]! }).locator('visible=true').click();
  await expect(visibleText(page, 'Correct!')).toBeVisible();
  await button(page, 'Show transcript').click();
  await expect(visibleText(page, /¿Qué te pongo\?/)).toBeVisible();
  await expect(visibleText(page, /It’s three euros fifty/)).toBeVisible();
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

test('Quran: shows its sources and a retry when the text cannot be loaded', async ({ page }) => {
  await addLearner(page, 'Abbu', 'Quranic Arabic', "Juz' Amma");
  await tab(page, 'Quran').click();
  await expect(visibleText(page, /Tanzil Project/)).toBeVisible();
  await expect(visibleText(page, /Loading surah 114|Could not load this surah|114\./)).toBeVisible();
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
