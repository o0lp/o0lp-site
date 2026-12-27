import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fill } from '../sites/fetchly-app/build.mjs';

test('each theme changes the page and the screenshot together', async ({ page }) => {
  await page.goto('http://fetchly-app.localhost:4173');
  const screenshot = page.getByTestId('app-screenshot');
  const color = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const seen = new Set([await color()]);
  for (const name of ['graphite', 'cobalt']) {
    await page.getByTestId(`theme-${name}`).check();
    await expect.poll(() => screenshot.evaluate((image) => image.complete && image.naturalWidth > 0 && image.currentSrc)).toContain(`/${name}.webp`);
    seen.add(await color());
  }
  expect(seen.size).toBe(3);
});

test('a release turns on every download, and without one the page explains the source', async () => {
  const page = readFileSync('sites/fetchly-app/download.html', 'utf8');
  const released = fill(page, '1.2.3');
  const files = [...released.matchAll(/releases\/download\/v1\.2\.3\/([^"]+)"/g)].map(([, file]) => file);
  // scripts/package-desktop.sh in o0lp/fetchly-app makes files with these names.
  expect(files.sort()).toEqual(['Fetchly-linux-x64.tar.gz', 'Fetchly-macos-apple-silicon.zip', 'Fetchly-macos-intel.zip', 'Fetchly-windows-x64.zip', 'SHA256SUMS.txt']);
  const waiting = fill(page, null);
  expect(waiting).not.toContain('releases/download');
  for (const html of [released, waiting]) {
    expect(html).toContain('id="source"');
    expect(html).not.toMatch(/<!-- (if|else|end|version|app)/);
  }
});

test('the header marks the current page', async ({ page }) => {
  await page.goto('http://fetchly-app.localhost:4173/guide');
  await expect(page.locator('header [aria-current=page]')).toHaveText('Guide');
});
