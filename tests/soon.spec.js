import { expect, test } from '@playwright/test';

const url = 'http://soon.localhost:4173/';

test('says that a trailer is coming while there is none', async ({ page }) => {
  await page.goto(url);
  await expect(page.getByTestId('no-trailer')).toBeVisible();
  await expect(page.getByTestId('play-trailer-button')).toBeHidden();
  await expect(page.getByTestId('more-trailers')).toBeHidden();
});

test('trailers play on the page, and only after a click', async ({ page }) => {
  const asked = [];
  await page.route('**/trailers.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'export const trailers = [{ id: "newest-id", title: "Newest" }, { id: "older-id", title: "Older" }];',
  }));
  await page.route('https://www.youtube-nocookie.com/**', (route) => {
    asked.push(new URL(route.request().url()).pathname);
    return route.fulfill({ contentType: 'text/html', body: '' });
  });
  await page.goto(url);
  await expect(page.getByTestId('no-trailer')).toBeHidden();
  await expect(page.getByTestId('play-trailer-button')).toBeVisible();
  expect(asked).toEqual([]);

  await page.getByTestId('play-trailer-button').click();
  await expect(page.getByTestId('screen').locator('iframe')).toHaveAttribute('title', 'Newest');
  await page.getByTestId('trailer-older-id').click();
  await expect(page.getByTestId('screen').locator('iframe')).toHaveAttribute('title', 'Older');
  await expect.poll(() => asked).toEqual(['/embed/newest-id', '/embed/older-id']);
});
