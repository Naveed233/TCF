import { expect, test } from '@playwright/test';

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

test('a skill tile opens its screen, which says what is coming', async ({ page }) => {
  await addLearner(page, 'Naveed', 'Japanese', 'JLPT N3');
  await page.getByLabel('Open Read').locator('visible=true').click();
  await expect(visibleText(page, 'Coming in the next update')).toBeVisible();
  await expect(visibleText(page, /Furigana and word meanings on tap/)).toBeVisible();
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
