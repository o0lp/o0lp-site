// The parts of the Softly, Fetchly and Waitr sites that react to the visitor. pages.spec.js covers the rest.
import { expect, test } from '@playwright/test';

test('Fetchly escapes a path parameter and refuses an empty one', async ({ page }) => {
  await page.goto('http://fetchly.localhost:4173/');
  await page.getByTestId('user-input').fill('a/b');
  await expect(page.locator('#uri')).toHaveText('https://example.test/users/a%2Fb/orders');
  await page.getByTestId('status-select').selectOption('404');
  await expect(page.locator('#code-out')).toHaveText('NotFound');
  await expect(page.locator('#ensure')).toHaveText('throws HttpRequestException');
  await page.getByTestId('user-input').fill('');
  await expect(page.locator('#route')).toHaveText('InvalidOperationException');
});

test('Waitr passes in time, and names what it waited for when it does not', async ({ page }) => {
  await page.goto('http://waitr.localhost:4173/');
  await expect(page.getByTestId('waitr-result')).toHaveText('Passes after 3.5 s, on check 8.');
  await page.getByTestId('timeout-input').fill('2');
  await expect(page.getByTestId('waitr-result')).toHaveText('TimeoutException: Timed out after 00:00:02 waiting for order 42 to ship (attempts: 4).');
});

test('the Copy button copies the command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('http://softly.localhost:4173/');
  await page.getByTestId('copy-code').first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('dotnet add package Softly.NUnit');
});

for (const [site, name] of [['softly', 'Softly.NUnit'], ['fetchly', 'Fetchly'], ['waitr', 'Waitr']]) {
  test(`${site} shows how to install and use the package, from every page`, async ({ page }) => {
    await page.goto(`http://${site}.localhost:4173/docs/getting-started`);
    await page.getByTestId('install-link').click();
    const section = page.getByTestId('install-section');
    await expect(section).toBeInViewport();
    await section.getByTestId('other-ways').click();
    await expect(section.getByText(new RegExp(`<PackageReference Include="${name}" Version="\\d+\\.\\d+\\.\\d+" />`))).toBeVisible();
  });
}
