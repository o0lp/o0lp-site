import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadSites, pagePath } from '../scripts/build.mjs';

const sites = await loadSites();
const at = (site, path = '/') => `http://${site.folder}.localhost:4173${path}`;
async function sitemapPaths(request, site) {
  const sitemap = await (await request.get('http://localhost:4173/sitemap.xml', { headers: { host: `${site.folder}.localhost:4173` } })).text();
  return [...sitemap.matchAll(/<loc>https:\/\/[^/]+([^<]*)<\/loc>/g)].map(([, path]) => path);
}

for (const site of sites.filter(({ redirect }) => !redirect)) {
  test.describe(site.host, () => {
    test('pages work, fit a phone and are accessible', async ({ page, request }) => {
      test.setTimeout(180_000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(`${page.url()}: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error' && !/404/.test(message.text())) errors.push(`${page.url()}: ${message.text()}`); });
      const outside = [];
      page.on('request', (request) => { if (!/^(data:|blob:)/.test(request.url()) && !request.url().startsWith(at(site))) outside.push(request.url()); });

      const paths = await sitemapPaths(request, site);
      expect(paths).toContain('/');
      for (const path of [...paths, '/no-such-page']) {
        for (const width of [1280, 360]) {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(at(site, path));
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is too wide at ${width}px`).toBeLessThanOrEqual(0);
        }
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => `${path} ${id}: ${nodes[0].target}`)).toEqual([]);
      }
      expect(errors).toEqual([]);
      expect(outside, 'a page may not load anything from another site by itself').toEqual([]);
    });

    test('links within the site lead to pages', async ({ page, request }) => {
      const localHost = `${site.folder}.localhost:4173`;
      for (const path of await sitemapPaths(request, site)) {
        await page.goto(at(site, path));
        const links = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
        for (const href of links) {
          const target = new URL(href);
          if (target.host !== localHost && target.hostname !== site.host && target.hostname !== `www.${site.host}`) continue;
          const response = await request.get(`http://localhost:4173${target.pathname}${target.search}`, { headers: { host: localHost }, maxRedirects: 0 });
          expect(response.status(), `${path} links to ${href}`).toBeLessThan(400);
        }
      }
    });
  });
}

test('page addresses match how Cloudflare serves the files', () => {
  expect(['index.html', 'privacy.html', 'guides/index.html', 'guides/first.html'].map(pagePath)).toEqual(['/', '/privacy', '/guides', '/guides/first']);
});

test('every site has its own address and folder', () => {
  expect(new Set(sites.map(({ host }) => host)).size).toBe(sites.length);
  expect(readdirSync('sites').length).toBe(sites.length);
});

test('the main site sends projects to their own sites once those exist', async ({ page }) => {
  await page.goto('http://home.localhost:4173/');
  for (const project of JSON.parse(readFileSync('sites/home/projects.json', 'utf8'))) {
    const site = sites.find(({ folder }) => folder === project.id);
    const link = page.getByTestId(`project-${project.id}-link`);
    const target = site ? `https://${site.host}/` : project.address ?? project.code;
    if (target) await expect(link).toHaveAttribute('href', target);
    else await expect(link).toHaveCount(0);
  }
});
