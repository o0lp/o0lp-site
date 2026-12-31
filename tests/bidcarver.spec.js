import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fill, guide, guidePage } from '../sites/bidcarver/build.mjs';
import { downloadRules } from '../scripts/build.mjs';

const site = JSON.parse(readFileSync('sites/bidcarver/site.json', 'utf8'));

test('a release turns on every download, and without one the page offers none', async () => {
  const page = readFileSync('sites/bidcarver/download.html', 'utf8');
  const released = fill(page, '1.2.3');
  const files = [...released.matchAll(/href="\/download\/([^"]+)"/g)].map(([, file]) => file);
  // eng/package.sh and eng/release.sh in o0lp/construction-estimator make files with these names.
  expect(files.sort()).toEqual(['windows-x64.zip', 'macos-apple-silicon.zip', 'macos-intel.zip', 'linux-x64.tar.gz'].map((name) => `Bidcarver-${name}`).concat('SHA256SUMS.txt').sort());
  // Each file that the page offers has an address that leads to it.
  expect(downloadRules(site).map(({ from }) => from.replace('/download/', ''))).toEqual(expect.arrayContaining(files));
  // Windows warns about a new download, so the button leads to the Microsoft Store, and the zip file is a link below it.
  expect(released).toMatch(/class="button" href="https:\/\/apps\.microsoft\.com\/detail\/9NZ34H8FN2P9" data-testid="store-windows"/);
  const waiting = fill(page, null);
  expect(waiting).not.toContain('href="/download/');
  expect(waiting).not.toContain('apps.microsoft.com');
  for (const html of [released, waiting]) {
    // The source is not public, so nothing may ask for it.
    expect(html).not.toMatch(/git clone|github\.com/);
    expect(html).not.toMatch(/<!-- (if|else|end|version|app)/);
  }
});

// The name until 0.1.1. Links to the old address and its files stay in other places, and that version opens its guide there.
test('the address and downloads of the old name still lead somewhere', async ({ request }) => {
  for (const path of ['/', '/guide/takeoff', '/license', '/download/ConstructionEstimator-windows-x64.zip']) {
    const old = await request.get(`http://localhost:4173${path}`, { headers: { host: 'construction-estimator.localhost:4173' }, maxRedirects: 0 });
    expect(old.status(), path).toBe(301);
    expect(old.headers().location).toBe(`https://bidcarver.com${path}`);
    const now = await request.get(`http://localhost:4173${path}`, { headers: { host: 'bidcarver.localhost:4173' }, maxRedirects: 0 });
    expect(now.status(), path).toBe(path.startsWith('/download/') ? 302 : 200);
  }
});

test('the header marks the current page', async ({ page }) => {
  await page.goto('http://bidcarver.localhost:4173/guide');
  await expect(page.locator('header [aria-current=page]')).toHaveText('Guide');
});

test('a phone gets pictures that can be read', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('http://bidcarver.localhost:4173/');
  const picture = page.locator('[data-testid=estimate-section] img');
  await picture.scrollIntoViewIfNeeded(); // It loads when it comes near the screen.
  const shown = () => picture.evaluate((image) => image.currentSrc && new URL(image.currentSrc).pathname);
  await expect.poll(shown).toBe('/img/blueprint/estimate-phone.webp');
});

// Released versions of the app open these addresses: HelpTopics.cs in o0lp/construction-estimator. Add new ones, but never change or remove one.
test('every guide page that the app opens is there', async ({ page }) => {
  const opened = ['', '/project', '/estimate', '/takeoff', '/sources', '/price-lists', '/markups', '/scope', '/revisions', '/job-costs', '/checks', '/crews', '/inputs', '/assemblies', '/library', '/spreadsheets', '/reports', '/bid', '/contract', '/files', '/sharing', '/themes', '/updates', '/shortcuts'];
  expect(guide.flatMap(([, pages]) => pages).map(([page]) => page === 'index' ? '' : `/${page}`).sort()).toEqual([...opened].sort());
  for (const path of opened) {
    const response = await page.goto(`http://bidcarver.localhost:4173/guide${path}`);
    expect(response.status(), path).toBe(200);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://bidcarver.com/guide${path}`);
  }
});

test('the guide leads from page to page', async ({ page }) => {
  await page.goto('http://bidcarver.localhost:4173/guide');
  await page.getByTestId('topic-takeoff').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to measure a drawing');
  await expect(page.getByTestId('guide-takeoff')).toHaveAttribute('aria-current', 'page');
  await page.getByTestId('next-page').click();
  await expect(page).toHaveURL(/\/guide\/sources$/);
});

test('the page and its pictures change to each theme of the app', async ({ page }) => {
  const missing = [];
  page.on('response', (response) => { if (response.status() >= 400) missing.push(response.url()); });
  await page.goto('http://bidcarver.localhost:4173/');
  const color = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const logo = () => page.getByTestId('logo').evaluate((svg) => [...svg.children].map((shape) => { const { fill, stroke } = getComputedStyle(shape); return fill + stroke; }).join());
  const seen = new Set([await color()]), logos = new Set([await logo()]);
  for (const theme of ['graphite', 'daylight', 'spruce', 'blueprint']) {
    await page.getByTestId(`theme-${theme}`).check();
    seen.add(await color());
    logos.add(await logo());
    for (const shot of ['handyman-shot', 'building-shot']) {
      await page.getByTestId(shot).scrollIntoViewIfNeeded();
      await expect(page.getByTestId(shot)).toHaveJSProperty('naturalWidth', 1200);
      expect(await page.getByTestId(shot).getAttribute('src')).toContain(`/${theme}/`);
    }
    for (const image of await page.locator('img[data-themed]').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0 && element.currentSrc)).toContain(`/img/${theme}/`);
    }
  }
  expect(seen.size).toBe(4);
  expect(logos.size).toBe(4);
  expect(missing).toEqual([]);
});

test('a guide page is the same with the line endings of Windows', () => {
  const source = readFileSync('sites/bidcarver/guide/files.html', 'utf8').replaceAll('\r\n', '\n');
  expect(guidePage(source.replaceAll('\n', '\r\n'), 'files')).toBe(guidePage(source, 'files'));
});

test('Pro can be read about but not bought, and the free version is a click away', async ({ page }) => {
  await page.goto('http://bidcarver.localhost:4173');
  await page.getByTestId('pricing-link').click();
  await expect(page.getByTestId('plan-pro')).toContainText('Coming soon');
  await expect(page.getByTestId('plan-company')).toContainText('Coming soon');
  for (const plan of ['plan-pro', 'plan-company']) await expect(page.getByTestId(plan).getByRole('button')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/\$[1-9]/);
  await page.getByTestId('get-free').click();
  await expect(page).toHaveURL(/\/download$/);
});
