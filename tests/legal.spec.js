import { expect, test } from '@playwright/test';
import { loadSites } from '../scripts/build.mjs';

const sites = (await loadSites()).filter(({ redirect }) => !redirect);

test('every site shows its disclaimer and copyright and links to its part of the legal page', async ({ page }) => {
  await page.goto('http://home.localhost:4173/legal');
  const parts = await page.locator('[id]').evaluateAll((elements) => elements.map(({ id }) => id));
  for (const site of sites) {
    for (const path of ['/', '/no-such-page']) {
      await page.goto(`http://${site.folder}.localhost:4173${path}`);
      await expect(page.getByTestId('legal-link')).toHaveAttribute('href', `https://o0lp.com/legal${site.legal ? `#${site.legal}` : ''}`);
      await expect(page.getByTestId('copyright')).toHaveText('© 2026 o0lp');
      if (site.disclaimer) await expect(page.getByTestId('disclaimer')).toHaveText(site.disclaimer);
      else await expect(page.getByTestId('site-footer')).toContainText('not medical advice');
    }
    if (site.legal) expect(parts, `sites/home/legal.html has no part for ${site.folder}`).toContain(site.legal);
    else expect(site.folder).toBe('home');
  }
});

// Released apps open these addresses, so they have to stay.
test('the legal page keeps the parts that apps link to', async ({ page }) => {
  await page.goto('http://home.localhost:4173/legal');
  for (const id of ['construction-estimator', 'fetchly-app']) await expect(page.locator(`#${id}`)).toHaveCount(1);
});
