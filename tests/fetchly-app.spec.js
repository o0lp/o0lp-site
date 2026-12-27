import { expect, test } from '@playwright/test';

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
