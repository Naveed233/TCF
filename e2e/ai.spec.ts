import { expect, test } from '@playwright/test';

import { button, longFrench, onboard, openTab, startExaminer, visibleText } from './helpers';

// Runs only against the deployed site (npm run e2e:live): needs Supabase + an AI key with credit.
test.describe.configure({ timeout: 240_000 });

test('a guest account is created automatically', async ({ page }) => {
  await onboard(page);
  await page.goto('/settings');
  await expect(visibleText(page, 'Signed in (guest account)')).toBeVisible({ timeout: 30_000 });
});

test('AI writing feedback: estimate, self-correct first, corrections, improved version', async ({ page }) => {
  await onboard(page);
  await page.goto('/writing/ee-logement?task=1');
  await page
    .getByPlaceholder('Écrivez votre texte ici…')
    .locator('visible=true')
    .first()
    .fill(
      "Salut Paul, j'espère que tu vas bien ! Je viens de déménager dans un nouveau appartement au centre-ville. Il est plus grand que l'ancien : il y a deux chambres et un petit balcon. Est-ce que tu veux venir samedi prochain ? On pourrait manger ensemble. À bientôt, Sara",
    );
  await button(page, 'Get AI feedback').click();
  await expect(visibleText(page, 'Estimated level')).toBeVisible({ timeout: 180_000 });
  await expect(visibleText(page, 'Try to fix it yourself first')).toBeVisible();
  await button(page, 'Show corrections').click();
  await expect(visibleText(page, 'Corrections')).toBeVisible();
  await button(page, /^Show$/).click();
  await expect(visibleText(page, 'Improved version (one level up)')).toBeVisible();
});

test('AI examiner answers a task 2 role-play question in French', async ({ page }) => {
  await onboard(page);
  await openTab(page, /Speaking/);
  await page.getByRole('tab', { name: 'Task 2' }).locator('visible=true').first().click();
  await button(page, 'Start the conversation').click();
  await expect(visibleText(page, 'Questions you could ask')).toBeVisible();
  await button(page, "I'm ready, start talking").click();
  const bubbles = page.getByText('Examinateur', { exact: true }).locator('visible=true');
  await expect(bubbles).toHaveCount(1, { timeout: 120_000 });
  await page.getByPlaceholder('Répondez en français…').locator('visible=true').first().fill('Bonjour, quel est le montant du loyer, s’il vous plaît ?');
  await button(page, /^Send$/).click();
  await expect(bubbles).toHaveCount(2, { timeout: 120_000 });
  await expect(page.locator('[role=alert]:visible')).toHaveCount(0);
});

test('AI speaking feedback with conversation review', async ({ page }) => {
  await onboard(page);
  await openTab(page, /Speaking/);
  await startExaminer(page);
  await page.getByPlaceholder('Répondez en français…').locator('visible=true').first().waitFor();
  await page.getByPlaceholder('Répondez en français…').locator('visible=true').first().fill(longFrench(40));
  await button(page, /^Send$/).click();
  await button(page, 'End now').click();
  await button(page, 'Get AI feedback').click();
  await expect(visibleText(page, 'Estimated level')).toBeVisible({ timeout: 180_000 });
});
