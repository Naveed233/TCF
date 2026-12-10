/* Captures the main screens of the web build for design review.
 * Usage: node scripts/serve-dist.cjs dist 8089 &  then  node scripts/design-screenshots.cjs <prefix>
 * Writes docs/design/<prefix>-*.png at deviceScaleFactor 2 (420 px mobile, 1200 px wide). */
const { chromium } = require('playwright');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://localhost:8089';
const prefix = process.argv[2] || 'shot';
const out = (name) => path.join(__dirname, '..', 'docs', 'design', `${prefix}-${name}.png`);

const vis = (page, sel) => page.locator(`${sel}:visible`).first();
const txt = (page, t) => page.getByText(t).locator('visible=true').first();
const btn = (page, text) => page.locator('[role=button]:visible', { hasText: text }).first();

async function onboard(page) {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE);
  await txt(page, 'Prepare for TCF Canada').waitFor();
}

async function shoot(page, name) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: out(name), fullPage: false });
  console.log('saved', out(name));
}

async function run(width, height, suffix) {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const s = (n) => shoot(page, `${n}${suffix}`);

  await onboard(page);
  await s('onboarding');
  await btn(page, 'NCLC 7').click();
  await btn(page, /^Start$/).click();
  await txt(page, 'Goal: NCLC 7 in all four skills').waitFor();
  await s('home');

  await page.getByRole('tab', { name: /Speaking/ }).click();
  await page.getByText('Speaking (Expression orale)').first().waitFor();
  await s('speaking');

  await btn(page, 'Start the conversation').click();
  await txt(page, /Answer in full sentences/).waitFor();
  await btn(page, 'Start the conversation').click();
  await txt(page, /Présentez-vous/).waitFor();
  await vis(page, '[placeholder="Répondez en français…"]').fill('Je suis infirmière.');
  await btn(page, /^Send$/).click();
  await txt(page, 'Pouvez-vous développer un peu, avec un exemple concret ?').waitFor();
  await vis(page, '[placeholder="Répondez en français…"]').fill("Je travaille à l'hôpital depuis six ans");
  await s('examiner');
  await btn(page, 'End now').click();
  await txt(page, 'What we measured').waitFor();
  await s('speaking-review');

  await page.goto(`${BASE}/writing`);
  await page.getByText('Writing (Expression écrite)').first().waitFor();
  await s('writing');
  await txt(page, 'Logement').click();
  await vis(page, '[placeholder="Écrivez votre texte ici…"]').fill(
    "Salut Paul,\n\nJe viens de déménager dans un nouvel appartement près du centre-ville. Il est lumineux et il y a un petit balcon.",
  );
  await s('writing-editor');

  await page.goto(`${BASE}/practice`);
  await txt(page, 'Reading & Listening').waitFor();
  await s('practice');
  await page.locator('[role=button]:visible', { hasText: /^Practise$/ }).first().click();
  await page.locator('[role=radio]:visible').first().click();
  await s('practice-question');

  await page.goto(`${BASE}/progress`);
  await txt(page, 'Estimated level by skill').waitFor();
  await s('progress');

  await page.goto(`${BASE}/settings`);
  await txt(page, 'Target level').waitFor();
  await s('settings');

  await browser.close();
}

(async () => {
  await run(420, 900, '');
  await run(1200, 860, '-wide');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
