import { expect, type Locator, type Page } from '@playwright/test';

/** Screens stay mounted in the navigation stack, so only target visible elements. */
export function button(page: Page, name: string | RegExp): Locator {
  return page.locator('[role=button]:visible', { hasText: name }).first();
}

export function visibleText(page: Page, text: string | RegExp): Locator {
  return page.getByText(text).locator('visible=true').first();
}

export function tab(page: Page, name: string): Locator {
  return page.getByRole('tab', { name, exact: true });
}

/** Fresh device: clears saved progress and opens the app on the new-learner screen. */
export async function freshStart(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(visibleText(page, 'Who is learning?')).toBeVisible();
}

/** Fills the new-learner screen and starts. */
export async function addLearner(page: Page, name: string, course: 'Japanese' | 'Spanish (Spain)' | 'Quranic Arabic', level: string) {
  await page.getByLabel('Learner name').locator('visible=true').fill(name);
  await page.getByRole('radio', { name: course }).locator('visible=true').click();
  await button(page, level).click();
  await button(page, /^Start$/).click();
}
