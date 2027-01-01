// Plays every demo in Safari's engine, which every browser on an iPhone uses. Only a Mac has the same video player as an
// iPhone, so CI runs this on one: APPLE=true npx playwright test tests/apple.spec.js
import { expect, devices, test } from '@playwright/test';

test.skip(!process.env.APPLE, 'needs Safari’s engine');
const { defaultBrowserType, ...iphone } = devices['iPhone 15'];
test.use({ ...iphone, browserName: 'webkit', launchOptions: {} });

const demos = {
  'fetchly-studio': [['flow'], ['code'], ['tour', 'job-tour'], ['chain', 'job-chain'], ['data-table', 'job-table'], ['curl', 'job-curl']],
  'bidcarver': [['tour'], ['takeoff'], ['sources'], ['revisions']],
  'softly': [['tour']],
  'fetchly': [['tour']],
  'waitr': [['tour']],
};

for (const [site, films] of Object.entries(demos)) {
  for (const [name, tab] of films) {
    test(`${site}: ${name} plays after a tap, and a chapter jumps`, async ({ page }) => {
      await page.goto(`http://${site}.localhost:4173/`);
      if (tab) await page.getByTestId(tab).tap();
      const video = page.getByTestId(`demo-${name}-video`);
      const time = () => video.evaluate((film) => (film.error ? film.error.message : !film.paused && film.currentTime));
      await page.getByTestId(`demo-${name}-play`).tap();
      await expect.poll(time, { timeout: 15000 }).toBeGreaterThan(1);
      const chapter = page.getByTestId(`demo-${name}-chapter-2`);
      await chapter.tap();
      await expect.poll(time).toBeGreaterThan(Number(await chapter.getAttribute('data-at')) + 0.5);
      await expect(page.getByTestId(`demo-${name}`)).toHaveAttribute('data-state', 'playing');
    });
  }
}
