// The guides of the package sites, and the choice of a programming language. No package has a second language yet, so a made-up one is built here.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import buildGuides from '../packages/guides.mjs';

const GUIDE = `---
title: How to try it
description: A made-up guide that shows what a reader sees when a package has two languages.
---
Text for everybody.

<!-- example:try-it -->

<!-- output:try-it -->

<!-- only:python -->
Python needs **pytest**.
<!-- end -->
`;
const settings = {
  name: 'Sample', repo: 'sample', ref: 'v1.0.0', languages: ['python', 'csharp'],
  docs: [{ slug: 'reference', nav: 'Reference', title: 'Reference', description: 'A made-up reference that shows code in both languages, and in one.' }],
  menu: [{ group: 'Start', pages: ['try-it', 'reference'] }],
};
const files = {
  'guides/sample/try-it.md': GUIDE,
  'guides/sample/examples/csharp/Tests.cs': 'class A\n{\n    // guide:try-it\n    Verify(1);\n    // guide:end\n}\n',
  'guides/sample/examples/python/test_it.py': '# guide:try-it\nverify(1)\n# guide:end\n',
  'guides/sample/output/csharp/try-it.txt': 'C# says one\n',
  'guides/sample/output/python/try-it.txt': 'Python says one\n',
  'sample/reference.md': '# Reference\n\n```csharp\nBoth();\n```\n\n```python\nboth()\n```\n\nIn between.\n\n```csharp\nAlone();\n```\n',
  'sample/changelog.md': '# Changelog\n\nNothing yet.\n',
};

/** Builds the sample package with some files changed, and returns the folder with its pages. */
async function build(folder, changes = {}, more = {}) {
  for (const [name, text] of Object.entries({ ...files, ...changes })) {
    if (text === null) continue;
    await mkdir(path.dirname(path.join(folder, name)), { recursive: true });
    await writeFile(path.join(folder, name), text);
  }
  const out = path.join(folder, 'out');
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, 'index.html'), '<!doctype html><title>Home</title>');
  await buildGuides('sample', out, { root: folder, settings: { ...settings, ...more } });
  return out;
}

let folder;
test.beforeEach(async () => { folder = await mkdtemp(path.join(tmpdir(), 'guides-')); });
test.afterEach(() => rm(folder, { recursive: true, force: true }));

async function show(page, out) {
  await page.route('http://sample.test/**', async route => {
    const { pathname } = new URL(route.request().url());
    const name = path.extname(pathname) ? pathname : `${pathname}.html`;
    const body = await readFile(path.join(out, name)).catch(() => null);
    const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' }[path.extname(name)];
    await (body ? route.fulfill({ body, contentType: type }) : route.fulfill({ status: 404, body: '' }));
  });
}

test('the dropdown switches the code, its output and the text, on every page', async ({ page }) => {
  await show(page, await build(folder));
  await page.goto('http://sample.test/docs/try-it');
  const select = page.getByTestId('language-select');
  const main = page.getByTestId('main-content');

  expect(await select.locator('option').allTextContents()).toEqual(['C#', 'Python']);
  await expect(main.getByText('Verify(1);')).toBeVisible();
  await expect(main.getByText('C# says one')).toBeVisible();
  await expect(main.getByText('verify(1)', { exact: true })).toBeHidden();
  await expect(main.getByText('Python needs')).toBeHidden();
  await expect(page.getByTestId('copy-code').filter({ visible: true })).toHaveCount(1);

  await select.selectOption('python');
  await expect(main.getByText('verify(1)', { exact: true })).toBeVisible();
  await expect(main.getByText('Python says one')).toBeVisible();
  await expect(main.getByText('Python needs')).toBeVisible();
  await expect(main.getByText('Verify(1);')).toBeHidden();
  await expect(page.getByTestId('copy-code').filter({ visible: true })).toHaveCount(1);

  await page.getByTestId('next-page').click();
  await expect(select).toHaveValue('python');
  await expect(main.getByText('both()', { exact: true })).toBeVisible();
  await expect(main.getByText('Both();')).toBeHidden();
  // There is no Python for this one, so it stays, and says what it is.
  await expect(main.getByText('Alone();')).toBeVisible();
  await expect(main.locator('[data-only="C#"]')).toHaveCount(1);
});

test('a link can choose the language, and an unknown one changes nothing', async ({ page }) => {
  await show(page, await build(folder));
  await page.goto('http://sample.test/docs/try-it?lang=python');
  await expect(page.getByText('verify(1)', { exact: true })).toBeVisible();
  await page.goto('http://sample.test/docs/try-it');
  await expect(page.getByTestId('language-select')).toHaveValue('python');
  await page.goto('http://sample.test/docs/try-it?lang=cobol');
  await expect(page.getByTestId('language-select')).toHaveValue('csharp');
  await expect(page.getByText('Verify(1);')).toBeVisible();
});

test('the dropdown has a name and enough contrast', async ({ page }) => {
  await show(page, await build(folder));
  await page.goto('http://sample.test/docs/try-it');
  await expect(page.getByLabel('Code in')).toBeVisible();
  expect((await new AxeBuilder({ page }).include('.language').analyze()).violations).toEqual([]);
});

test('a package with one language has no dropdown and no text for others', async () => {
  const html = await readFile(path.join(await build(folder, {}, { languages: ['csharp'] }), 'docs/try-it.html'), 'utf8');
  expect(html).toContain('says one');
  for (const word of ['language-select', 'data-language', 'pytest', 'language.js']) expect(html).not.toContain(word);
});

test('a guide shows shared code, and a package that does not need it still builds', async () => {
  const shared = { 'guides/shared/csharp/Site.cs': '// guide:site\nShared();\n// guide:end\n', 'guides/shared/python/site.py': '# guide:site\nshared()\n# guide:end\n' };
  await build(folder, shared);
  const out = await build(folder, { ...shared, 'guides/sample/try-it.md': `${GUIDE}\n<!-- example:site -->\n` });
  const html = await readFile(path.join(out, 'docs/try-it.html'), 'utf8');
  expect(html).toContain('Shared');
  expect(html).toContain('shared()');
});

for (const [what, changes, message] of [
  ['a package takes the name of a shared example', { 'guides/shared/python/site.py': '# guide:try-it\nx\n# guide:end\n' }, '"try-it" is a shared example'],
  ['an example is missing in one language', { 'guides/sample/examples/python/test_it.py': '\n' }, 'needs the example "try-it" in Python'],
  ['an output is missing in one language', { 'guides/sample/output/python/try-it.txt': null }, 'npm run examples -- --update'],
  ['no guide shows an example', { 'guides/sample/examples/python/more.py': '# guide:other\nx\n# guide:end\n' }, 'No guide of Sample shows the Python example other'],
  ['an example has no end', { 'guides/sample/examples/python/more.py': '# guide:other\nx\n' }, 'has no "guide:end"'],
  ['code is written in the text', { 'guides/sample/try-it.md': `${GUIDE}\n\`\`\`csharp\nx\n\`\`\`\n` }, 'Move it to the examples'],
  ['the menu lacks a guide', { 'guides/sample/lost.md': GUIDE }, 'lacks lost'],
]) {
  test(`the build stops when ${what}`, async () => {
    await expect(build(folder, changes)).rejects.toThrow(message);
  });
}
