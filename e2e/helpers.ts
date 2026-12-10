import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Screens stay mounted in the navigation stack, so only target visible elements. */
export function button(page: Page, name: string | RegExp): Locator {
  return page.locator('[role=button]:visible', { hasText: name }).first();
}

export function radio(page: Page, name: string): Locator {
  return page.locator('[role=radio]:visible', { hasText: name }).first();
}

export function visibleText(page: Page, text: string | RegExp): Locator {
  return page.getByText(text).locator('visible=true').first();
}

/** Fresh start: clears saved progress, then finishes onboarding with a target level. */
export async function onboard(page: Page, target = 7) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(visibleText(page, 'Prepare for TCF Canada')).toBeVisible();
  await button(page, `NCLC ${target}`).click();
  await button(page, /^Start$/).click();
  await expect(visibleText(page, `Goal: NCLC ${target} in all four skills`)).toBeVisible();
}

export async function openTab(page: Page, label: RegExp) {
  await page.getByRole('tab', { name: label }).click();
}

type Item = { id: string; targetNclc: number; question: string; options: string[]; answerIndex: number; script?: string; glossary: { term: string }[] };

export function items(section: 'ce' | 'co'): Item[] {
  return JSON.parse(readFileSync(join(__dirname, '..', 'content', 'items', `${section}.json`), 'utf8')).items;
}

export function longFrench(words: number): string {
  const base = "je travaille dans un hôpital depuis plusieurs années et j'aime beaucoup aider les patients chaque jour";
  const out: string[] = [];
  while (out.length < words) out.push(...base.split(' '));
  return out.slice(0, words).join(' ') + '.';
}

/** Opens the AI examiner from the Speaking tab and starts the conversation (tasks 1 and 3). */
export async function startExaminer(page: Page) {
  await button(page, 'Start the conversation').click();
  await expect(visibleText(page, /Answer in full sentences/)).toBeVisible();
  await button(page, 'Start the conversation').click();
}
