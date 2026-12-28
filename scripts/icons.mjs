// Draws icon-192.png of each site from its icon.svg. Google's results show no SVG icons. Run it after you add or change an icon.svg: node scripts/icons.mjs
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { loadSites, root } from './build.mjs';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 192, height: 192 } });
for (const { folder } of await loadSites()) {
  const path = `${root}/sites/${folder}/icon`;
  if (!existsSync(`${path}.svg`)) continue;
  await page.setContent(`<style>body{margin:0}svg{display:block;width:192px;height:192px}</style>${await readFile(`${path}.svg`, 'utf8')}`);
  await page.screenshot({ path: `${path}-192.png`, omitBackground: true });
}
await browser.close();
