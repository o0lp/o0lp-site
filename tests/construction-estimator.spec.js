import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fill } from '../sites/construction-estimator/build.mjs';

test('a release turns on every download, and without one the page explains the source', async () => {
  const page = readFileSync('sites/construction-estimator/download.html', 'utf8');
  const released = fill(page, '1.2.3');
  const files = [...released.matchAll(/releases\/download\/v1\.2\.3\/([^"]+)"/g)].map(([, file]) => file);
  // eng/package.sh and eng/release.sh in o0lp/construction-estimator make files with these names.
  expect(files.sort()).toEqual(['windows-x64.zip', 'macos-apple-silicon.zip', 'macos-intel.zip', 'linux-x64.tar.gz'].map((name) => `ConstructionEstimator-${name}`).concat('SHA256SUMS.txt').sort());
  const waiting = fill(page, null);
  expect(waiting).not.toContain('releases/download');
  for (const html of [released, waiting]) {
    expect(html).toContain('id="source"');
    expect(html).not.toMatch(/<!-- (if|else|end|version|app)/);
  }
});

test('the header marks the current page', async ({ page }) => {
  await page.goto('http://construction-estimator.localhost:4173/guide');
  await expect(page.locator('header [aria-current=page]')).toHaveText('Guide');
});

test('a phone gets pictures that can be read', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('http://construction-estimator.localhost:4173/');
  const shown = () => page.locator('[data-testid=estimate-section] img').evaluate((image) => new URL(image.currentSrc).pathname);
  await expect.poll(shown).toBe('/img/estimate-phone.webp');
});
