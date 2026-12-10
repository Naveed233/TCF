import { expect, test } from '@playwright/test';

import { button, onboard, openTab, visibleText } from './helpers';

const editor = (page: import('@playwright/test').Page) => page.getByPlaceholder('Écrivez votre texte ici…').locator('visible=true').first();

test.beforeEach(async ({ page }) => {
  await onboard(page);
  await openTab(page, /Writing/);
});

test('lists the writing sets and opens a set at task 1', async ({ page }) => {
  for (const theme of ['Logement', 'Travail', 'Loisirs', 'Études et formation', 'Environnement', 'Santé et vie quotidienne']) {
    await expect(visibleText(page, theme)).toBeVisible();
  }
  await visibleText(page, 'Logement').click();
  await expect(visibleText(page, /\(60 à 120 mots\)/)).toBeVisible();
});

test('task switching, task 3 documents and the English toggle', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await page.getByRole('tab', { name: /Task 3/ }).locator('visible=true').first().click();
  await expect(visibleText(page, /Document 1/)).toBeVisible();
  await expect(visibleText(page, 'Vaut-il mieux être propriétaire ou locataire ?')).toBeVisible();
  await button(page, 'Show English').click();
  await expect(visibleText(page, /Present both points of view/)).toBeVisible();
  await page.getByRole('tab', { name: /Task 2/ }).locator('visible=true').first().click();
  await expect(visibleText(page, /\(120 à 150 mots\)/)).toBeVisible();
});

test('word counter, range status, accent keys and autosave', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await editor(page).fill('Salut Paul, je viens de déménager dans un appartement');
  await expect(visibleText(page, /9 words · target 60–120/)).toBeVisible();
  await expect(visibleText(page, 'Too short')).toBeVisible();
  await page.getByRole('button', { name: 'Insert é', exact: true }).locator('visible=true').first().click();
  await expect(editor(page)).toHaveValue(/appartementé$/);
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(editor(page)).toHaveValue(/appartementé$/);
  await expect(visibleText(page, /Saved on this device/)).toBeVisible();
});

test('long text shows "Too long"', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await editor(page).fill(Array.from({ length: 130 }, () => 'mot').join(' '));
  await expect(visibleText(page, 'Too long')).toBeVisible();
});

test('phrase bank: search, favourite and insert', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await editor(page).fill('Le loyer est cher.');
  await button(page, /^Phrases$/).click();
  await page.getByPlaceholder('Search phrases (FR or EN)').locator('visible=true').first().fill('cependant');
  await expect(visibleText(page, 'Cependant, …')).toBeVisible();
  await page.getByRole('button', { name: 'Add to favourites' }).locator('visible=true').first().click();
  await page.getByPlaceholder('Search phrases (FR or EN)').locator('visible=true').first().fill('');
  await button(page, '★ Favourites').click();
  await expect(visibleText(page, 'Cependant, …')).toBeVisible();
  await page.getByRole('button', { name: 'Insert phrase' }).locator('visible=true').first().click();
  await expect(editor(page)).toHaveValue('Le loyer est cher. Cependant, ');
});

test('exam timer starts and pauses', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await expect(visibleText(page, '⏱ 60:00')).toBeVisible();
  await button(page, /^Start$/).click();
  await page.waitForTimeout(2500);
  await expect(visibleText(page, /⏱ 59:5\d/)).toBeVisible();
  await button(page, /^Pause$/).click();
});

test('AI feedback needs text first, then reports server status cleanly', async ({ page }) => {
  await visibleText(page, 'Logement').click();
  await expect(button(page, 'Get AI feedback')).toHaveAttribute('aria-disabled', 'true');
  await editor(page).fill("Salut Paul, j'espère que tu vas bien. Je viens de déménager dans un nouvel appartement.");
  await button(page, 'Get AI feedback').click();
  // Offline build: "needs the server". Live build: feedback or a clear server message. Never a crash.
  await expect(page.locator('[role=alert]:visible').or(visibleText(page, 'Estimated level'))).toBeVisible({ timeout: 120_000 });
});
