import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fill } from '../sites/fetchly-studio/build.mjs';
import { downloadRules } from '../scripts/build.mjs';

const site = JSON.parse(readFileSync('sites/fetchly-studio/site.json', 'utf8'));

test('each theme changes the page and the screenshot together', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173');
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

test('a release turns on every download, and without one the page offers none', async () => {
  const page = readFileSync('sites/fetchly-studio/download.html', 'utf8');
  const released = fill(page, site.release, site.runner);
  const files = [...released.matchAll(/href="\/download\/([^"]+)"/g)].map(([, file]) => file);
  // scripts/package-desktop.sh in o0lp/fetchly-app makes files with these names.
  expect(files.sort()).toEqual(['Fetchly-linux-x64.tar.gz', 'Fetchly-macos-apple-silicon.zip', 'Fetchly-macos-intel.zip', 'Fetchly-windows-x64.zip', `Fetchly.Cli.${site.runner}.nupkg`, 'SHA256SUMS.txt']);
  // Each file that the page offers has an address that leads to it.
  expect(downloadRules(site).map(({ from }) => from.replace('/download/', ''))).toEqual(expect.arrayContaining(files));
  const waiting = fill(page, null);
  expect(waiting).not.toContain('href="/download/');
  for (const html of [released, waiting]) {
    // The source is not public, so nothing may ask for it.
    expect(html).not.toMatch(/git clone|github\.com/);
    expect(html).not.toMatch(/<!-- (if|else|end|version|app)/);
  }
});

// The newest runner needs a key on a build server. Until keys are sold, the steps have to install one that runs there without.
test('the page about CI installs a runner that works on a build server, from a download that is there', () => {
  const html = fill(readFileSync('sites/fetchly-studio/run-api-tests-in-ci.html', 'utf8'), site.release, site.runner);
  const runners = [...html.matchAll(/\/download\/(Fetchly\.Cli\.[\d.]+\.nupkg)/g)].map(([, file]) => file);
  expect(new Set(runners)).toEqual(new Set([`Fetchly.Cli.${site.runner}.nupkg`, `Fetchly.Cli.${site.release}.nupkg`]));
  expect(downloadRules(site).map(({ from }) => from)).toEqual(expect.arrayContaining(runners.map((file) => `/download/${file}`)));
  for (const steps of html.match(/<pre[\s\S]*?<\/pre>/g).filter((text) => text.includes('tool install'))) {
    expect(steps).toContain(`--version ${site.runner} `);
    expect(steps).not.toContain(site.release);
  }
  // The source is not public, so a build can't use it.
  expect(html).not.toMatch(/git clone|uses: o0lp\/|dotnet pack|docker build/);
});

test('an older file keeps its address after a newer release', () => {
  const downloads = { repository: 'o0lp/o0lp-site', tag: 'app-2.0.0', files: ['new.zip'], older: { 'app-1.0.0': ['old.1.0.0.nupkg'] } };
  expect(downloadRules({ folder: 'app', downloads })).toEqual([
    { from: '/download/new.zip', to: 'https://github.com/o0lp/o0lp-site/releases/download/app-2.0.0/new.zip' },
    { from: '/download/old.1.0.0.nupkg', to: 'https://github.com/o0lp/o0lp-site/releases/download/app-1.0.0/old.1.0.0.nupkg' },
  ]);
});

// UpdateCheck.cs in both apps reads this address. Installed copies keep doing that, so never change it.
for (const app of ['fetchly-studio', 'bidcarver']) test(`${app} gives installed copies the released version, which has its downloads`, async ({ page }) => {
  const { release, downloads } = JSON.parse(readFileSync(`sites/${app}/site.json`, 'utf8'));
  const response = await page.goto(`http://${app}.localhost:4173/version.json`);
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe(`{"version":"${release}"}\n`);
  // The releases keep the name of the app's repository.
  expect(downloads.tag).toBe(`${app.replace('fetchly-studio', 'fetchly-app')}-${release}`);
});

test('the header marks the current page', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173/guide');
  await expect(page.locator('header [aria-current=page]')).toHaveText('Guide');
});

test('every guide that the app opens exists and is in the menu', async ({ page }) => {
  // HelpTopics.cs in o0lp/fetchly-app has the same list. Installed copies keep using these addresses, so never remove one.
  const addresses = ['/guide', '/guide/import', '/guide/requests', '/guide/requests#headers', '/guide/sign-in', '/guide/checks', '/guide/captures',
    '/guide/options', '/guide/environments', '/guide/results', '/guide/projects', '/guide/reports', '/run-api-tests-in-ci', '/guide/shortcuts', '/guide/updates', '/guide/problems',
    '/guide/write-tests', '/guide/record', '/guide/coverage', '/guide/history', '/guide/ci-setup', '/guide/performance', '/guide/shared-steps', '/guide/settings-files', '/guide/tests-as-code'];
  for (const address of addresses) {
    const response = await page.goto(`http://fetchly-studio.localhost:4173${address}`);
    expect(response?.status() ?? 200, address).toBe(200);
    if (address.includes('#')) await expect(page.locator(`[id="${address.split('#')[1]}"]`)).toBeInViewport();
    if (address.startsWith('/guide')) await expect(page.locator('.toc [aria-current=page]')).toHaveAttribute('href', address.split('#')[0]);
  }
});

test('the guides lead from one to the next', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173/guide/import');
  await page.getByTestId('next-guide').click();
  await expect(page).toHaveURL(/\/guide\/write-tests$/);
  await page.getByTestId('all-guides').click();
  await page.getByTestId('open-problems').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Solve a problem');
  await expect(page.getByTestId('next-guide')).toHaveCount(0);
});

test('the features page leads from its menu to each part, and to the guide for it', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173');
  await page.getByTestId('features-link').click();
  const parts = await page.getByTestId('feature-menu').getByRole('link').evaluateAll((links) => links.map((link) => link.hash.slice(1)));
  expect(parts).toEqual(['start', 'tools', 'checks', 'data', 'sign-in', 'performance', 'reports', 'ci']);
  for (const part of parts) {
    await page.getByTestId(`jump-${part}`).click();
    await expect(page.getByTestId(`feature-${part}`).getByRole('heading')).toBeInViewport();
    await expect(page.getByTestId(`${part}-guide`)).toHaveAttribute('href', /^\/(guide|import|run)/);
  }
});

test('the prices, terms and refund policy can be read before anything is on sale', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173');
  await page.getByTestId('footer-pricing').click();
  await page.getByTestId('terms-link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms of sale');
  await expect(page.getByTestId('not-on-sale')).toContainText('aren’t on sale yet');
  await page.getByTestId('refunds-link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Refund policy');
  await expect(page.getByTestId('not-on-sale')).toContainText('aren’t on sale yet');
  await page.getByTestId('footer-terms').click();
  await expect(page).toHaveURL(/\/terms$/);
  await page.getByTestId('footer-refunds').click();
  await expect(page).toHaveURL(/\/refunds$/);
});

test('Pro can be read about but not bought, and the free version is a click away', async ({ page }) => {
  await page.goto('http://fetchly-studio.localhost:4173');
  await page.getByTestId('pricing-link').click();
  await expect(page.getByTestId('plan-pro')).toContainText('$49 once');
  await expect(page.getByTestId('plan-company')).toContainText('$299 a year');
  await expect(page.getByTestId('buy-pro')).toHaveText('Buy Pro: coming soon');
  await expect(page.getByTestId('buy-company')).toHaveText('Buy a license: coming soon');
  for (const buy of ['buy-pro', 'buy-company']) expect(await page.getByTestId(buy).evaluate((label) => label.closest('a, button'))).toBeNull();
  await page.getByTestId('get-free').click();
  await expect(page).toHaveURL(/\/download$/);
});
