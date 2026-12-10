import { expect, test } from '@playwright/test';

import { button, items, onboard, openTab, radio, visibleText } from './helpers';

test.beforeEach(async ({ page }) => {
  await onboard(page);
  await openTab(page, /Read\/Listen/);
});

test('reading: wrong answer explained and sent to review, set summary, review deck, progress', async ({ page }) => {
  const level4 = items('ce').filter((i) => i.targetNclc === 4);
  // NCLC 4 is the second level card.
  await page.locator('[role=button]:visible', { hasText: /^Practise$/ }).nth(1).click();

  for (const [n, item] of level4.entries()) {
    await expect(visibleText(page, item.question)).toBeVisible();
    const pick = n === 0 ? (item.answerIndex + 1) % 4 : item.answerIndex; // first one wrong on purpose
    await radio(page, item.options[pick]!).click();
    if (n === 0) {
      await expect(visibleText(page, /Not quite\. The answer is/)).toBeVisible();
      await expect(visibleText(page, 'Added to your review deck.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Question 1, incorrect' }).locator('visible=true').first()).toBeVisible();
    } else {
      await expect(visibleText(page, 'Correct!')).toBeVisible();
    }
    if (n < level4.length - 1) await button(page, /^Next$/).click();
  }
  await expect(visibleText(page, `Set complete: ${level4.length - 1}/${level4.length}`)).toBeVisible();

  await button(page, 'Review mistakes').click();
  await expect(visibleText(page, level4[0]!.question)).toBeVisible();
  await button(page, 'Show answer').click();
  await expect(visibleText(page, level4[0]!.options[level4[0]!.answerIndex]!)).toBeVisible();
  await button(page, /^Good$/).click();
  await expect(visibleText(page, 'All done for now')).toBeVisible();

  await page.goto('/progress');
  await expect(visibleText(page, `${level4.length} answers · ${level4.length - 1} correct`)).toBeVisible();
});

test('reading: words to know and the question navigator', async ({ page }) => {
  await page.locator('[role=button]:visible', { hasText: /^Practise$/ }).first().click();
  const first = items('ce').filter((i) => i.targetNclc === 3)[0]!;
  await button(page, 'Words to know').click();
  await expect(visibleText(page, new RegExp(first.glossary[0]!.term))).toBeVisible();
  await page.getByRole('button', { name: /^Question 2, not answered/ }).locator('visible=true').first().click();
  await expect(visibleText(page, /Question 2 of/)).toBeVisible();
});

test('listening: play, answer, then the transcript unlocks', async ({ page }) => {
  await page.getByRole('tab', { name: 'Listening (CO)' }).locator('visible=true').first().click();
  await page.locator('[role=button]:visible', { hasText: /^Practise$/ }).first().click();
  const item = items('co').filter((i) => i.targetNclc === 3)[0]!;
  await button(page, '▶ Listen').click();
  await expect(button(page, '▶ Listen again')).toBeVisible();
  await expect(button(page, 'Show transcript')).toBeHidden();
  await radio(page, item.options[item.answerIndex]!).click();
  await expect(visibleText(page, 'Correct!')).toBeVisible();
  await button(page, 'Show transcript').click();
  await expect(visibleText(page, item.script!)).toBeVisible();
});
