import { readdirSync, statSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { checkPage } from '../scripts/check.mjs';
import { fillDemos } from '../scripts/demo.mjs';

const sites = ['fetchly-studio', 'bidcarver', 'softly', 'fetchly', 'waitr'];
const at = (site) => `http://${site}.localhost:4173/`;
// The demo at the top of each start page.
const first = (site) => (site === 'fetchly-studio' ? 'flow' : 'tour');
const playing = (page, name) => page.getByTestId(`demo-${name}-video`).evaluate((video) => !video.paused && video.currentTime > 0);

for (const site of sites) {
  const top = first(site);
  test(`${site}: the first demo starts by itself without sound, and the others wait`, async ({ page }) => {
    const videos = [];
    page.on('request', (request) => { if (/\.(webm|mp4)$/.test(request.url())) videos.push(new URL(request.url()).pathname); });
    await page.goto(at(site));
    await page.getByTestId(`demo-${top}`).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page, top)).toBe(true);
    await expect(page.getByTestId(`demo-${top}-video`)).toHaveJSProperty('muted', true);
    await expect(page.getByTestId(`demo-${top}-play`)).toBeHidden();
    expect(new Set(videos)).toEqual(new Set([`/video/${top}.webm`]));
  });

  test(`${site}: nothing plays by itself for people who want less motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const videos = [];
    page.on('request', (request) => { if (/\.(webm|mp4)$/.test(request.url())) videos.push(request.url()); });
    await page.goto(at(site));
    await page.getByTestId(`demo-${top}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    expect(videos).toEqual([]);
    await page.getByTestId(`demo-${top}-play`).click();
    await expect.poll(() => playing(page, top)).toBe(true);
  });

  test(`${site}: a phone gets close-ups, and only after a tap`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const videos = [];
    page.on('request', (request) => { if (/\.(webm|mp4)$/.test(request.url())) videos.push(new URL(request.url()).pathname); });
    await page.goto(at(site));
    await page.getByTestId(`demo-${top}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    expect(videos).toEqual([]);
    await page.getByTestId(`demo-${top}-play`).click();
    await expect.poll(() => playing(page, top)).toBe(true);
    expect(videos).toEqual([`/video/${top}-phone.webm`]);
  });
}

test('the first demo starts when the browser reports two changes at once', async ({ page }) => {
  // A busy computer reports "not in view" and "in view" together. The page once read only the first and never started.
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      constructor(callback) { this.callback = callback; }
      observe() { setTimeout(() => this.callback([{ isIntersecting: false }, { isIntersecting: true }], this)); }
      disconnect() {}
    };
  });
  await page.goto(at('bidcarver'));
  await expect.poll(() => playing(page, 'tour')).toBe(true);
});

test('a chapter jumps to its moment, although the server sends only whole files', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(at('bidcarver'));
  const chapter = page.getByTestId('demo-takeoff-chapter-3');
  const start = Number(await chapter.getAttribute('data-at'));
  expect(start).toBeGreaterThan(5);
  await chapter.click();
  await expect(chapter).toHaveAttribute('aria-current', '');
  const time = await page.getByTestId('demo-takeoff-video').evaluate((video) => video.currentTime);
  expect(time).toBeGreaterThanOrEqual(start);
});

test('a chapter of a demo that already plays leaves it playing, not loading', async ({ page }) => {
  // The browser reports no new start for a video that plays, so the page stayed at "loading". Found in Safari's engine on 2027-01-01.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(at('bidcarver'));
  await page.getByTestId('demo-takeoff-play').click();
  await expect.poll(() => playing(page, 'takeoff')).toBe(true);
  await page.getByTestId('demo-takeoff-chapter-2').click();
  await expect(page.getByTestId('demo-takeoff')).toHaveAttribute('data-state', 'playing');
  expect(await playing(page, 'takeoff')).toBe(true);
});

test('one demo stops when another starts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(at('bidcarver'));
  await page.getByTestId('demo-takeoff-play').click();
  await expect.poll(() => playing(page, 'takeoff')).toBe(true);
  await page.getByTestId('demo-sources-play').click();
  await expect.poll(() => playing(page, 'sources')).toBe(true);
  expect(await playing(page, 'takeoff')).toBe(false);
});

test('a demo that can’t load offers to try again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/video/takeoff.*m*', (route) => (/\.webp$/.test(route.request().url()) ? route.continue() : route.abort()));
  await page.goto(at('bidcarver'));
  await page.getByTestId('demo-takeoff-play').click();
  await expect(page.getByTestId('demo-takeoff')).toHaveAttribute('data-state', 'failed');
  await page.unroute('**/video/takeoff.*m*');
  await page.getByTestId('demo-takeoff-play').click();
  await expect.poll(() => playing(page, 'takeoff')).toBe(true);
});

test('the demos of Fetchly App are tabs that also work with the arrow keys', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(at('fetchly-studio'));
  await expect(page.getByTestId('demo-tour')).toBeVisible();
  await expect(page.getByTestId('demo-chain')).toBeHidden();
  await page.getByTestId('job-tour').press('ArrowDown');
  await expect(page.getByTestId('job-chain')).toBeFocused();
  await expect(page.getByTestId('demo-chain')).toBeVisible();
  await expect(page.getByTestId('demo-tour')).toBeHidden();
});

test('no demo is large', () => {
  for (const site of sites) {
    for (const file of readdirSync(`sites/${site}/video`)) expect(statSync(`sites/${site}/video/${file}`).size, `${site}/${file}`).toBeLessThan(6 * 1024 * 1024);
  }
});

test('a page can’t ask for a demo that isn’t there', async () => {
  await expect(fillDemos('<!-- demo:nothing label="Nothing" -->', 'sites/fetchly-studio')).rejects.toThrow('needs video/nothing.json');
  await expect(fillDemos('<!-- demo:tour -->', 'sites/fetchly-studio')).rejects.toThrow('needs a label');
});

test('a demo that a build forgot to fill in is a problem', () => {
  // The comment once stayed on the package sites, and the page only looked empty there.
  const page = '<!-- demo:tour label="A test" -->';
  expect(checkPage(page, { file: 'index.html', html: page })).toContain('has a demo that the build of its site did not fill in');
});
