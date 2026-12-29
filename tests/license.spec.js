import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { licenseSale } from '../scripts/license-sale.mjs';

const email = 'licenses@o0lp.com';
const licenseSales = { price: '$1 a year', checkout: 'https://example.com/buy' };

for (const site of ['construction-estimator', 'fetchly-studio']) {
  test(`${site} shows what its settings switch on`, async ({ page }) => {
    const settings = JSON.parse(readFileSync(`sites/${site}/site.json`, 'utf8'));
    await page.goto(`http://${site}.localhost:4173/license`);
    await expect(page.getByTestId('how-to-buy')).toBeVisible();
    await expect(page.getByTestId('license-buy')).toHaveCount(settings.licenseSales ? 1 : 0);
    await expect(page.getByTestId('license-price')).toHaveCount(settings.licenseSales ? 1 : 0);
    await expect(page.getByTestId('license-email')).toHaveCount(settings.licenseEmail ? 1 : 0);
  });
}

test('sales and the address are separate switches', () => {
  expect(licenseSale({}, 'app')).toContain('https://o0lp.com/contact?about=app');
  const waiting = licenseSale({ licenseEmail: email }, 'app');
  expect(waiting).toContain(`mailto:${email}`);
  expect(waiting).toContain('not on sale yet');
  const open = licenseSale({ licenseEmail: email, licenseSales }, 'app');
  expect(open).toContain('href="https://example.com/buy"');
  expect(open).toContain('$1 a year');
  expect(open).not.toContain('not on sale');
});

test('a half-finished switch stops the build', () => {
  expect(() => licenseSale({ licenseSales }, 'app')).toThrow('licenseEmail');
  expect(() => licenseSale({ licenseEmail: email, licenseSales: { price: '$1' } }, 'app')).toThrow('checkout');
  expect(() => licenseSale({ licenseEmail: 'me@example.com' }, 'app')).toThrow('o0lp.com');
});
