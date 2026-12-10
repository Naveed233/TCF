import { expect, test } from '@playwright/test';

import { button, onboard, openTab, visibleText } from './helpers';

test('onboarding sets the target level and the next step starts with speaking', async ({ page }) => {
  await onboard(page, 8);
  await expect(visibleText(page, /Start with speaking/)).toBeVisible();
  await button(page, 'Practise speaking').click();
  await expect(visibleText(page, 'Speaking (Expression orale)')).toBeVisible();
});

test('every tab and the settings screen open', async ({ page }) => {
  await onboard(page);
  await openTab(page, /Speaking/);
  await expect(visibleText(page, 'Speaking (Expression orale)')).toBeVisible();
  await openTab(page, /Writing/);
  await expect(visibleText(page, 'Writing (Expression écrite)')).toBeVisible();
  await openTab(page, /Read\/Listen/);
  await expect(visibleText(page, 'Reading & Listening').first()).toBeVisible();
  await openTab(page, /Progress/);
  await expect(visibleText(page, 'Estimated level by skill')).toBeVisible();
  await openTab(page, /Home/);
  await page.getByLabel('Settings').locator('visible=true').first().click();
  await expect(visibleText(page, 'Target level')).toBeVisible();
  await expect(visibleText(page, /Offline build|Signed in \(guest account\)|Not connected/)).toBeVisible();
});

test('changing the target in settings updates home', async ({ page }) => {
  await onboard(page, 7);
  await page.goto('/settings');
  await button(page, 'NCLC 6').click();
  await page.goto('/');
  await expect(visibleText(page, 'Goal: NCLC 6 in all four skills')).toBeVisible();
});

test('progress survives a reload', async ({ page }) => {
  await onboard(page, 9);
  await page.waitForTimeout(1000); // autosave is debounced
  await page.reload();
  await expect(visibleText(page, 'Goal: NCLC 9 in all four skills')).toBeVisible();
});

test('delete my data clears everything and returns to onboarding', async ({ page }) => {
  await onboard(page, 8);
  await page.goto('/settings');
  await button(page, /^Delete my data$/).click();
  await button(page, 'Yes, delete everything').click();
  await expect(visibleText(page, 'Prepare for TCF Canada')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(visibleText(page, 'Prepare for TCF Canada')).toBeVisible();
});

test('compliance notice is shown', async ({ page }) => {
  await onboard(page);
  await expect(visibleText(page, /Unofficial practice\. TCF is a trademark of France Éducation international/)).toBeVisible();
});
