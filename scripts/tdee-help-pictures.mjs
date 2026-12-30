// Takes the pictures in the TDEE Fit's help guide again: npm run build && node scripts/tdee-help-pictures.mjs
// Run it when the form, the label or the activity bars look different, then look at the pictures and their alt texts.
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import config from '../playwright.config.js';

const folder = fileURLToPath(new URL('../sites/tdee-fit/img/', import.meta.url));
await mkdir(folder, { recursive: true });
const browser = await chromium.launch(config.use.launchOptions);
const server = spawn(process.execPath, [fileURLToPath(new URL('serve.mjs', import.meta.url))], { stdio: 'ignore' });
try {
  const context = await browser.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2, timezoneId: 'America/New_York', permissions: ['clipboard-write'] });
  const page = await context.newPage();
  const at = (id) => page.getByTestId(id);
  const address = 'http://tdee-fit.localhost:4173/';
  for (let attempt = 0; ; attempt += 1) {
    try { await page.goto(address); break; } catch (error) { if (attempt > 20) throw error; await page.waitForTimeout(250); }
  }

  /** Saves everything between the first and the last of these elements, with some space around it. */
  async function save(name, ids, space = 16) {
    const boxes = await Promise.all(ids.map((id) => at(id).evaluate((element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { left: left + scrollX, top: top + scrollY, right: right + scrollX, bottom: bottom + scrollY };
    })));
    const x = Math.min(...boxes.map(({ left }) => left)) - space;
    const y = Math.min(...boxes.map(({ top }) => top)) - space;
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: `${folder}help-${name}.png`, fullPage: true,
      clip: { x, y, width: Math.max(...boxes.map(({ right }) => right)) + space - x, height: Math.max(...boxes.map(({ bottom }) => bottom)) + space - y },
    });
  }

  await at('age').fill('30');
  await at('weight').fill('75');
  await at('height-cm').fill('175');
  await at('sex-female').check();
  await at('activity').selectOption('moderate');
  await at('eligibility').check();
  await at('calculate').click();
  await at('dash-when').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await save('dashboard', ['dashboard', 'results', 'result-tag'], 22);
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);
  await save('form', ['calculator-form']);
  await save('result', ['results', 'result-tag'], 22);
  await save('levels', ['level-sedentary', 'level-active']);
  await at('copy-result').click();
  await at('copy-status').getByText('Copied').waitFor();
  await save('actions', ['result-actions']);
  await at('units-imperial').check();
  await save('units', ['calculator-form']);
  await page.setViewportSize({ width: 760, height: 560 });
  await page.evaluate(() => scrollTo(0, 0));
  await at('theme-button').click();
  await at('theme-midnight').check();
  await at('themes').evaluate((dialog) => dialog.scrollTo(0, 230));
  await page.screenshot({ path: `${folder}help-theme.png` });
  await at('theme-storm').check();
  await at('themes-done').click();
  await page.setViewportSize({ width: 1180, height: 900 });
  await page.goto(`${address}badges`);
  await at('badges-best').locator('img').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await save('badges', ['badges-card', 'badges-share']);
} finally {
  await browser.close();
  server.kill();
}
