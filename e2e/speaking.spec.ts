import { expect, test, type Page } from '@playwright/test';

import { button, longFrench, onboard, openTab, radio, startExaminer, visibleText } from './helpers';

const answerBox = (page: Page) => page.getByPlaceholder('Répondez en français…').locator('visible=true').first();

async function say(page: Page, text: string) {
  await answerBox(page).fill(text);
  await button(page, /^Send$/).click();
}

test.beforeEach(async ({ page }) => {
  await onboard(page);
  await openTab(page, /Speaking/);
});

test('task 1 with the examiner: opening, develop request, follow-up, review with metrics', async ({ page }) => {
  await startExaminer(page);
  await expect(visibleText(page, /Présentez-vous/)).toBeVisible({ timeout: 60_000 });

  await say(page, 'Je suis infirmière.');
  // Offline examiner: fixed "develop" line. Live: AI line or a clear error.
  await expect(
    visibleText(page, 'Pouvez-vous développer un peu, avec un exemple concret ?').or(page.locator('[role=alert]:visible')),
  ).toBeVisible({ timeout: 60_000 });

  await button(page, 'End now').click();
  await expect(visibleText(page, 'What we measured')).toBeVisible();
  await expect(visibleText(page, '1 answer')).toBeVisible();
  await expect(visibleText(page, '1 short answer')).toBeVisible();
  await expect(visibleText(page, /Vous : Je suis infirmière\./)).toBeVisible();
});

test('curious examiner interrupts a very long (memorised) answer in task 1', async ({ page }) => {
  await radio(page, 'The Curious Examiner').click();
  await startExaminer(page);
  await expect(visibleText(page, /Présentez-vous/)).toBeVisible({ timeout: 60_000 });
  await say(page, longFrench(110));
  await expect(visibleText(page, /Je me permets de vous interrompre/).or(page.locator('[role=alert]:visible'))).toBeVisible({ timeout: 60_000 });
});

test('task 3: the examiner pushes back with the first objection', async ({ page }) => {
  await page.getByRole('tab', { name: 'Task 3' }).locator('visible=true').first().click();
  await button(page, /remote work/).click();
  await startExaminer(page);
  await expect(visibleText(page, /télétravail/)).toBeVisible({ timeout: 60_000 });
  await say(page, longFrench(30));
  await expect(
    visibleText(page, 'Mais ne pensez-vous pas que le télétravail isole les employés ?').or(page.locator('[role=alert]:visible')),
  ).toBeVisible({ timeout: 60_000 });
});

test('hide examiner text for listening practice', async ({ page }) => {
  await startExaminer(page);
  await expect(visibleText(page, /Présentez-vous/)).toBeVisible({ timeout: 60_000 });
  await button(page, 'Hide examiner text').click();
  await expect(visibleText(page, '• • •')).toBeVisible();
  await expect(visibleText(page, /Présentez-vous/)).toBeHidden();
});

test('task 2 role-play: needs the AI server (offline) or shows preparation (live)', async ({ page }) => {
  await page.getByRole('tab', { name: 'Task 2' }).locator('visible=true').first().click();
  const offline = await visibleText(page, /Task 2 role-plays need the AI server/).isVisible();
  if (offline) {
    await expect(button(page, 'Start the conversation')).toHaveAttribute('aria-disabled', 'true');
  } else {
    await button(page, 'Start the conversation').click();
    await expect(visibleText(page, /Preparation · 2:00/)).toBeVisible();
    await expect(visibleText(page, 'Questions you could ask')).toBeVisible();
  }
});

test('surprise me picks a topic', async ({ page }) => {
  await button(page, 'Surprise me').click();
  await expect(visibleText(page, /Présentez-vous|Parlez de/)).toBeVisible();
});

test('redo starts a fresh session with the same examiner', async ({ page }) => {
  await startExaminer(page);
  await expect(visibleText(page, /Présentez-vous/)).toBeVisible({ timeout: 60_000 });
  await button(page, 'End now').click();
  await button(page, 'Redo with the same examiner').click();
  await expect(visibleText(page, /Answer in full sentences/)).toBeVisible();
});

test('solo practice: script, read aloud with a recording, memory cues, then review', async ({ page }) => {
  await page.locator('[role=button]:visible', { hasText: /^Introduce yourself/ }).nth(1).click();
  await expect(visibleText(page, 'Write your plan or script')).toBeVisible();
  const script = "Je m'appelle Ana. Je suis infirmière à Lisbonne depuis six ans. J'aime aider les patients chaque jour.";
  await page.getByLabel('Your script').locator('visible=true').first().fill(script);
  await button(page, 'Next: read it aloud').click();
  await expect(visibleText(page, script)).toBeVisible();

  await button(page, /^Record$/).click();
  await expect(button(page, /^Stop \(/)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await button(page, /^Stop \(/).click();
  await expect(button(page, /Recording 1/)).toBeVisible({ timeout: 15_000 });

  await button(page, 'Next: from memory').click();
  await expect(visibleText(page, /Je m'appelle Ana\. …/)).toBeVisible();
  await button(page, 'Next: feedback').click();
  await button(page, 'Continue to AI feedback').click();
  await expect(visibleText(page, 'What we measured')).toBeVisible();
  await expect(visibleText(page, /Je suis infirmière à Lisbonne/)).toBeVisible();
});

test('speaking review reports AI status cleanly (offline: needs server)', async ({ page }) => {
  await startExaminer(page);
  await expect(visibleText(page, /Présentez-vous/)).toBeVisible({ timeout: 60_000 });
  await say(page, longFrench(25));
  await button(page, 'End now').click();
  await button(page, 'Get AI feedback').click();
  await expect(page.locator('[role=alert]:visible').or(visibleText(page, 'Estimated level'))).toBeVisible({ timeout: 120_000 });
});
