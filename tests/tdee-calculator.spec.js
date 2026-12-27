import { expect, test } from '@playwright/test';

const address = 'http://tdee-calculator.localhost:4173';

async function fillIn(page) {
  await page.goto(address);
  await page.getByTestId('age').fill('30');
  await page.getByTestId('weight').fill('75');
  await page.getByTestId('height-cm').fill('175');
  await page.getByTestId('sex-female').check();
  await page.getByTestId('activity').selectOption('moderate');
  await page.getByTestId('eligibility').check();
  await page.getByTestId('calculate').click();
}

test('shows a marked example until the form is complete', async ({ page }) => {
  await page.goto(address);
  await page.getByTestId('calculate').click();
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,633');
});

test('calculates, and follows later changes', async ({ page }) => {
  await fillIn(page);
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await expect(page.getByTestId('resting-value')).toHaveText('1,533 kcal');
  await page.getByTestId('age').fill('');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
  await page.getByTestId('age').fill('40');
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,298');
});

test('converts measurements when the units change', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('units-imperial').check();
  await expect(page.getByTestId('height-ft')).toHaveValue('5');
  await expect(page.getByTestId('height-in')).toHaveValue('8.9');
  await expect(page.getByTestId('weight')).toHaveValue('165.3');
});

test('explains measurements that give no usable estimate', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('height-cm').fill('1');
  await page.getByTestId('weight').fill('1');
  await expect(page.getByTestId('form-error')).toContainText('do not produce a usable estimate');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
});

test('clearing removes the measurements', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('clear').click();
  await expect(page.getByTestId('age')).toHaveValue('');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
});

test('never sends or stores measurements', async ({ page }) => {
  const requests = [];
  await page.goto(address);
  page.on('request', (request) => requests.push(request.url()));
  await page.evaluate(() => { window.name = 'same page'; });
  await page.getByTestId('age').fill('30');
  await page.getByTestId('weight').fill('75');
  await page.getByTestId('height-cm').fill('175');
  await page.getByTestId('sex-male').check();
  await page.getByTestId('eligibility').check();
  await page.getByTestId('calculate').click();
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  // The browser may still fetch the tab icon. Nothing else, and nothing with data in it.
  expect(requests.filter((url) => url !== `${address}/icon.svg`)).toEqual([]);
  expect(await page.evaluate(() => [window.name, location.search, localStorage.length, sessionStorage.length])).toEqual(['same page', '', 0, 0]);
});

test('the chart agrees with the calculator', async ({ page }) => {
  await page.goto(`${address}/tdee-chart`);
  await expect(page.getByTestId('chart-male').getByRole('row')).toHaveCount(16);
  // 10 × 75 + 6.25 × 178 − 5 × 35 + 5 = 1,692.5, times 1.2.
  await expect(page.getByTestId('chart-male').getByRole('row', { name: '75 kg' })).toContainText('2,031');
});
