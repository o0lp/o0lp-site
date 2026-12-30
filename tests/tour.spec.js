// The tour that a first visit offers. The rules are in docs/tour.md.
import { existsSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadSites } from '../scripts/build.mjs';
import { checkTour } from '../scripts/check.mjs';

const sites = (await loadSites()).filter(({ redirect }) => !redirect);
const withTour = sites.filter(({ folder }) => existsSync(`sites/${folder}/tour.json`));
const tourOf = ({ folder }) => JSON.parse(readFileSync(`sites/${folder}/tour.json`, 'utf8'));
const at = ({ folder }, path = '/') => `http://${folder}.localhost:4173${path}`;
const person = (page) => page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const question = (page) => page.getByTestId('tour-question');
const opened = (page) => expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
const clean = async (page) => expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`)).toEqual([]);

for (const site of withTour) {
  for (const width of [1280, 360]) {
    test(`${site.host} offers its tour once, at ${width} pixels`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await person(page);
      await page.setViewportSize({ width, height: 740 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(at(site));
      await expect(question(page)).toBeVisible();
      const { height } = await question(page).boundingBox();
      expect(height, 'the question stays small').toBeLessThan(740 / 3);
      await clean(page);
      await page.getByTestId('tour-yes').click();
      await expect(question(page)).toHaveCount(0);

      const { steps } = tourOf(site);
      for (const [index, step] of steps.entries()) {
        await expect(page.getByTestId('tour-title')).toHaveText(step.title);
        await expect(page.getByTestId('tour-title')).toBeFocused();
        await expect(page.getByTestId('tour-count')).toHaveText(`${index + 1} of ${steps.length}`);
        const [text, spot] = await Promise.all([page.getByTestId('tour').boundingBox(), page.locator('.tour-spot').boundingBox()]);
        expect(text.x >= 0 && text.y >= 0 && text.x + text.width <= width && text.y + text.height <= 740, `step ${index + 1} is on the screen`).toBe(true);
        const part = await page.locator(step.at).filter({ visible: true }).first().boundingBox();
        expect(spot.width > 20 && spot.height > 20 && spot.y + spot.height > part.y && spot.y < part.y + part.height, `step ${index + 1} has its light on its part`).toBe(true);
        if (width < 640) expect(text.y >= spot.y + spot.height || text.y + text.height <= spot.y, `step ${index + 1} covers nothing that it shows`).toBe(true);
        if (!index) await clean(page);
        await page.getByTestId(index === steps.length - 1 ? 'tour-done' : 'tour-next').click();
      }
      await expect(page.getByTestId('tour')).toHaveCount(0);
      expect(await page.evaluate(() => scrollY)).toBe(0);

      await page.reload();
      await opened(page);
      await page.waitForTimeout(1000);
      await expect(question(page)).toHaveCount(0);
      await page.getByTestId('tour-start').click();
      await expect(page.getByTestId('tour-title')).toHaveText(steps[0].title);
      expect(errors).toEqual([]);
    });
  }
}

test('“No, thanks” counts for good, and the keyboard is enough', async ({ page }) => {
  await person(page);
  await page.goto('http://home.localhost:4173/');
  await question(page).waitFor();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('tour-yes')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(question(page)).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(1000);
  await expect(question(page)).toHaveCount(0);

  await page.getByTestId('tour-start').press('Enter');
  await page.getByTestId('tour-next').click();
  await page.getByTestId('tour-back').click();
  await expect(page.getByTestId('tour-back')).toHaveCount(0);
  await page.getByTestId('tour-close').click();
  await expect(page.getByTestId('tour')).toHaveCount(0);
  await page.getByTestId('tour-start').press('Enter');
  await expect(page.getByTestId('tour-count')).toHaveText('1 of 4');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tour')).toHaveCount(0);
  await expect(page.locator('.tour-spot')).toHaveCount(0);
  await expect(page.getByTestId('tour-start')).toBeFocused();
});

test('whoever starts to fill in the form isn’t asked any longer', async ({ page }) => {
  await person(page);
  await page.goto('http://tdee-fit.localhost:4173/');
  await question(page).waitFor();
  await page.getByTestId('age').focus();
  await expect(question(page)).toHaveCount(0);
});

test('nobody is asked when the browser can’t remember the answer', async ({ page }) => {
  await person(page);
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await page.goto('http://softly.localhost:4173/');
  await opened(page);
  await page.waitForTimeout(1000);
  await expect(question(page)).toHaveCount(0);
});

test('an automated browser is never asked, and #tour starts it anyway', async ({ page }) => {
  await page.goto('http://softly.localhost:4173/');
  await opened(page);
  await page.waitForTimeout(1000);
  await expect(question(page)).toHaveCount(0);
  await page.goto('http://softly.localhost:4173/#tour');
  await expect(page.getByTestId('tour-count')).toHaveText('1 of 4');
});

test('only start pages have a tour, and the sites with one short page have none', async ({ page }) => {
  expect(sites.filter((site) => !withTour.includes(site)).map(({ folder }) => folder)).toEqual(['game-starter-kit', 'soon']);
  await person(page);
  await page.goto('http://tdee-fit.localhost:4173/help');
  await opened(page);
  await expect(page.getByTestId('tour-start')).toHaveCount(0);
});

test('the build refuses a tour that points at nothing or goes on for too long', () => {
  const tour = tourOf(withTour[0]), page = tour.steps.map(({ at: part }) => part.replace(/^\[data-testid=(.*)\]$/, '<b data-testid="$1">')).join('');
  expect(checkTour(tour, page)).toEqual([]);
  expect(checkTour(tour, '')).toHaveLength(tour.steps.length);
  expect(checkTour({ ...tour, steps: [...tour.steps, ...tour.steps] }, page)).toEqual([`needs 3 to 5 steps, not ${tour.steps.length * 2}`]);
  expect(checkTour({ ...tour, look: {} }, page)).toHaveLength(5);
});
