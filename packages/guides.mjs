// Makes the guide pages of the package sites. packages/<name>/ holds a copy of the reference from the package's repository,
// and packages/guides/<name>/ the step-by-step guides, which are written here. See packages/README.md.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Marked } from 'marked';
import hljs from 'highlight.js/lib/common';
import { fillDemos } from '../scripts/demo.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const packages = JSON.parse(await readFile(path.join(here, 'packages.json'), 'utf8'));
const everyone = Object.values(packages);

const escape = text => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const unescape = html => html.replace(/&(amp|lt|gt|quot|#39);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[n]);
// The programming languages that a package can have, in the order of the dropdown. packages.json says which ones it has.
export const LANGUAGES = { csharp: 'C#', python: 'Python', typescript: 'TypeScript', java: 'Java' };
const languages = { shell: 'bash', sh: 'bash', powershell: 'bash', xml: 'xml', json: 'json', ...Object.fromEntries(Object.keys(LANGUAGES).map(id => [id, id])) };
const highlight = (code, language) =>
  languages[language] ? hljs.highlight(code, { language: languages[language] }).value : escape(code);
// The same rule as GitHub, so that links to a heading work in both places.
const slugify = text => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

/** Turns a link in the repository into one that works on the site. */
function resolveLink(site, from, href) {
  if (/^(https?:|mailto:|#|\/)/.test(href)) {
    const own = href.match(/^https:\/\/github\.com\/o0lp\/([\w-]+)\/blob\/main\/docs\/([\w-]+)\.md(#.*)?$/i);
    const other = own && everyone.find(s => s.repo === own[1].toLowerCase());
    if (other?.docs.some(d => d.slug === own[2])) return `https://${other.repo}.o0lp.com/docs/${own[2]}${own[3] ?? ''}`;
    return href;
  }
  const [target, hash] = href.split('#');
  const file = path.posix.normalize(path.posix.join(path.posix.dirname(from), target));
  const suffix = hash ? `#${hash}` : '';
  if (file === 'docs/index.md') return `/docs${suffix}`;
  if (file === 'changelog.md') return `/changelog${suffix}`;
  const doc = site.pages.find(d => `docs/${d.slug}.md` === file);
  if (doc) return `/docs/${doc.slug}${suffix}`;
  return `https://github.com/o0lp/${site.repo}/blob/${site.ref}/${file}${suffix}`;
}

/** Reads the pieces of code between "guide:<name>" and "guide:end" in the examples of one language. */
async function readExamples(folder) {
  const examples = new Map();
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    const file = path.join(entry.parentPath, entry.name);
    const directories = path.relative(folder, file).split(path.sep).slice(0, -1);
    if (!entry.isFile() || directories.some(name => ['bin', 'obj', 'node_modules', 'target', '__pycache__'].includes(name) || name.startsWith('.'))) continue;
    let name;
    let lines = [];
    for (const line of (await readFile(file, 'utf8')).replaceAll('\r\n', '\n').split('\n')) {
      const mark = line.match(/^\s*(?:\/\/|#) guide:([\w-]+)\s*$/)?.[1];
      if (!mark) { if (name) lines.push(line); continue; }
      if ((mark === 'end') !== Boolean(name)) throw new Error(`${file} has "guide:${mark}" where ${name ? `the end of "${name}"` : 'the start of an example'} should be.`);
      if (mark !== 'end') { name = mark; continue; }
      if (examples.has(name)) throw new Error(`Two examples in ${folder} are called "${name}".`);
      const indent = Math.min(...lines.filter(text => text.trim()).map(text => text.match(/^\s*/)[0].length));
      examples.set(name, lines.map(text => text.slice(indent)).join('\n').trim());
      name = undefined;
      lines = [];
    }
    if (name) throw new Error(`The example "${name}" in ${file} has no "guide:end".`);
  }
  return examples;
}

/** Keeps the text for the languages that the package has. Without a choice, nothing needs a mark. */
function forLanguages(site, markdown) {
  const known = ids => ids.forEach(id => { if (!LANGUAGES[id]) throw new Error(`"only:${id}" is not one of ${Object.keys(LANGUAGES).join(', ')}.`); });
  return markdown
    // A part of the page: <!-- only:python,java --> … <!-- end -->
    .replace(/^<!-- only:([\w,]+) -->\n([\s\S]*?)^<!-- end -->$/gm, (_, list, text) => {
      known(list.split(','));
      const ids = list.split(',').filter(id => site.languages.includes(id));
      if (!ids.length) return '';
      return site.languages.length === 1 ? text : `<div data-language="${ids.join(' ')}">\n\n${text}\n</div>\n`;
    })
    // A few words in a sentence, in the order of LANGUAGES: [[`WithQuery` // `query` // `query` // `query`]]
    .replace(/\[\[(.*? \/\/ .*?)\]\](?!\])/g, (_, list) => {
      const words = list.split(' // ');
      const all = Object.keys(LANGUAGES);
      if (words.length !== all.length) throw new Error(`"[[${list}]]" needs its words for ${all.join(', ')}.`);
      const groups = Map.groupBy(site.languages, id => words[all.indexOf(id)]);
      return groups.size === 1 ? [...groups.keys()][0] : [...groups].map(([text, ids]) => `<span data-language="${ids.join(' ')}">${text}</span>`).join('');
    });
}

/** Reads a step-by-step guide and fills in its examples and outputs in each language of the package. */
async function readGuide(site, folder, slug, examples, used) {
  const text = (await readFile(path.join(folder, `${slug}.md`), 'utf8')).replaceAll('\r\n', '\n');
  const [, title, description, body] = text.match(/^---\ntitle: (.+)\ndescription: (.+)\n---\n([\s\S]+)$/) ?? [];
  if (!body) throw new Error(`${folder}/${slug}.md needs its title and description at the top.`);
  if (site.languages.some(language => new RegExp(`^\`\`\`${language}\\b`, 'm').test(body.replace(/^<!-- only:[\s\S]*?^<!-- end -->$/gm, '')))) {
    throw new Error(`${folder}/${slug}.md has code in its text. Move it to the examples, where it is run, and where each language needs it.`);
  }
  // An example in a part for some languages is needed in those only.
  const marked = body.replace(/^<!-- only:([\w,]+) -->\n[\s\S]*?^<!-- end -->$/gm, (part, list) => part.replace(/^<!-- (example|output):([\w-]+) -->$/gm, `<!-- $1:$2 ${list} -->`));
  let markdown = forLanguages(site, marked);
  for (const [mark, kind, name, list] of markdown.matchAll(/^<!-- (example|output):([\w-]+)(?: ([\w,]+))? -->$/gm)) {
    const blocks = [];
    for (const language of site.languages.filter(id => !list || list.split(',').includes(id))) {
      if (kind === 'example') {
        used.add(name);
        const code = examples.get(language).get(name);
        if (!code) throw new Error(`The guide "${slug}" of ${site.name} needs the example "${name}" in ${LANGUAGES[language]}.`);
        blocks.push(`\`\`\`${language}${list ? ' part' : ''}\n${code}\n\`\`\``);
      } else {
        const file = path.join(folder, 'output', language, `${name}.txt`);
        const output = await readFile(file, 'utf8').catch(() => { throw new Error(`The guide "${slug}" of ${site.name} needs ${file}. "npm run examples -- --update" writes it.`); });
        // A report is Markdown and can have blocks of code itself, so the fence around it has to be longer.
        const fence = '`'.repeat(Math.max(3, ...[...output.matchAll(/`+/g)].map(([ticks]) => ticks.length + 1)));
        blocks.push(`${fence}output-${language}${list ? ' part' : ''}\n${output.replaceAll('\r\n', '\n').trimEnd()}\n${fence}`);
      }
    }
    markdown = markdown.replace(mark, () => blocks.join('\n\n'));
  }
  const nav = title.replace(/^How to (.)/, (_, first) => first.toUpperCase());
  return { slug, title, nav, description, markdown, source: `packages/guides/${site.repo}/${slug}.md` };
}

/** Puts blocks of code that follow each other, each in another language, into one that the reader switches. */
function groupLanguages(site, tokens) {
  const grouped = [];
  for (const token of tokens) {
    // "part" says that it stands in a part for some languages, so it needs no label.
    const [tag, part] = token.type === 'code' ? (token.lang ?? '').split(' ') : [];
    const language = tag?.replace('output-', '');
    if (!LANGUAGES[language]) { grouped.push(token); continue; }
    if (!site.languages.includes(language)) continue;
    const before = grouped.findLast(one => one.type !== 'space');
    const kind = token.lang.startsWith('output-') ? 'output' : 'code';
    if (before?.group && before.kind === kind && !before.group.some(one => one.language === language)) before.group.push({ language, text: token.text });
    else grouped.push({ ...token, kind, part, group: [{ language, text: token.text }] });
  }
  return grouped;
}

function render(site, from, markdown) {
  const headings = [];
  const seen = new Map();
  // Test ids say what an element is. A second one of the same name gets a number.
  const testIds = new Map();
  const testId = (kind, text) => {
    const base = `${kind}-${unescape(text.replace(/<[^>]+>/g, '')).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}`;
    const count = (testIds.get(base) ?? 0) + 1;
    testIds.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };
  let section = 'intro';
  const marked = new Marked({
    hooks: { processAllTokens: tokens => groupLanguages(site, tokens) },
    renderer: {
      heading({ tokens, depth, text }) {
        const html = this.parser.parseInline(tokens);
        if (depth === 1) return '';
        const base = slugify(text.replace(/[`*]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count ? `${base}-${count}` : base;
        section = id;
        if (depth === 2) headings.push({ id, html: html.replace(/<\/?a[^>]*>/g, '') });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      code({ text, lang, group, kind, part }) {
        const choice = site.languages.length > 1 && !part;
        // Code that exists in one language only says which one that is, because the reader may have chosen another.
        if (group) return group.map(one => `<pre tabindex="0"${kind === 'output' ? ' data-output' : ''}${group.length > 1 ? ` data-language="${one.language}"` : choice ? ` data-only="${LANGUAGES[one.language]}"` : ''}><code>${kind === 'output' ? escape(one.text) : highlight(one.text, one.language)}</code></pre>\n`).join('');
        return `<pre tabindex="0"><code>${highlight(text, lang)}</code></pre>\n`;
      },
      link({ href, tokens }) {
        const html = this.parser.parseInline(tokens);
        return `<a href="${escape(resolveLink(site, from, href))}" data-testid="${testId('link', html)}">${html}</a>`;
      },
      table(token) {
        const cells = (row, tag) => row.map(c => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('');
        return `<div class="table" tabindex="0"><table data-testid="${testId('table', section)}"><thead><tr>${cells(token.header, 'th')}</tr></thead><tbody>\n${token.rows.map(r => `<tr>${cells(r, 'td')}</tr>`).join('\n')}\n</tbody></table></div>\n`;
      },
    },
  });
  return { html: marked.parse(markdown), headings };
}

const chooser = ({ languages: ids }) => ids.length < 2 ? '' : `<p class="language" hidden><label for="language">Code in</label>
<select id="language" data-testid="language-select">${ids.map(id => `<option value="${id}">${LANGUAGES[id]}</option>`).join('')}</select></p>
`;

/** The version of each language, with a link to its package. */
const versions = ({ ref, languages: ids, releases = {} }) => [ref.slice(1), ...ids.filter(id => releases[id]).map(id =>
  `<a href="${releases[id].page}" data-testid="${id}-package-link">${releases[id].version}</a> for ${LANGUAGES[id]}`)]
  .join(', ').replace(',', ' for C#,').replace(/, (?=[^,]*$)/, ' and ');

function page(site, { slug, title, description, body, headings = [], source }) {
  const place = site.pages.findIndex(one => one.slug === slug);
  const next = site.pages[place + 1];
  const link = (href, text, id) =>
    `<li><a href="${href}" data-testid="nav-${id}"${id === slug ? ' aria-current="page"' : ''}>${escape(text)}</a></li>`;
  const own = source.startsWith('packages/');
  const address = own ? `https://github.com/o0lp/o0lp-site/blob/main/${source}` : `https://github.com/o0lp/${site.repo}/blob/${source === 'changelog.md' ? 'main' : site.ref}/${source}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | ${site.name}</title>
<meta name="description" content="${escape(description)}">
${site.languages.length > 1 ? '<script src="/language.js"></script>\n' : ''}<link rel="stylesheet" href="/docs.css">
<link rel="stylesheet" href="/style.css">
<!-- shared:head -->
</head>
<body class="docs-page">
<a class="skip" href="#main" data-testid="skip-link">Skip to the text</a>
<header class="top" data-testid="site-header">
<a class="brand" href="/" data-testid="home-link">${site.name}</a>
<nav aria-label="Main">
<a href="/#install" data-testid="install-link">Install</a>
<a href="/docs" data-testid="docs-link">Guides</a>
<a href="https://www.nuget.org/packages/${site.name}" data-testid="nuget-link">NuGet</a>
<a href="https://github.com/o0lp/${site.repo}" data-testid="github-link">GitHub</a>
</nav>
</header>
<div class="docs">
<main id="main" data-testid="main-content">
<h1>${escape(title)}</h1>
${/data-(language|only)=/.test(body) ? chooser(site) : ''}${headings.length > 2 ? `<nav class="toc" aria-label="On this page" data-testid="page-contents"><ul>\n${headings.map(h => `<li><a href="#${h.id}" data-testid="contents-${h.id}">${h.html}</a></li>`).join('\n')}\n</ul></nav>\n` : ''}${body}
${place >= 0 && next ? `<p class="next">Next: <a href="/docs/${next.slug}" data-testid="next-page">${escape(next.nav)}</a></p>\n` : ''}<p class="source"><a href="${address}" data-testid="source-link">See this page on GitHub</a>. It describes ${site.name} ${versions(site)}.</p>
</main>
<nav class="docs-nav" aria-label="Guides" data-testid="docs-nav">
<ul>
${link('/docs', 'All guides', 'index')}
</ul>
${site.menu.map(({ group, pages }) => `<h2>${escape(group)}</h2>\n<ul>\n${pages.map(one => link(`/docs/${one.slug}`, one.nav, one.slug)).join('\n')}\n</ul>`).join('\n')}
<h2>Versions</h2>
<ul>
${link('/changelog', 'Changelog', 'changelog')}
</ul>
</nav>
</div>
<footer data-testid="site-footer">
<!-- shared:support -->
<!-- shared:footer -->
</footer>
<script src="/copy.js" type="module"></script>
</body>
</html>
`;
}

/** Fills in the pages of the menu: the guides that are written here, and the reference from the package's repository. */
async function readPages(settings, root) {
  const site = { ...settings, languages: Object.keys(LANGUAGES).filter(id => settings.languages.includes(id)) };
  const folder = path.join(root, 'guides', site.repo);
  const examples = new Map();
  // Code in "shared" belongs to all packages, so a package need not show it.
  const used = new Set();
  for (const language of site.languages) {
    const own = await readExamples(path.join(folder, 'examples', language));
    const shared = await readExamples(path.join(root, 'guides', 'shared', language)).catch(error => { if (error.code === 'ENOENT') return new Map(); throw error; });
    for (const name of shared.keys()) {
      if (own.has(name)) throw new Error(`"${name}" is a shared example, so ${site.name} needs another name in ${LANGUAGES[language]}.`);
      used.add(name);
    }
    examples.set(language, new Map([...shared, ...own]));
  }
  const markdown = async slug => (await readFile(path.join(root, site.repo, `${slug}.md`), 'utf8')).replace(/^\[Guide index\]\(index\.md\)\n/m, '');
  site.menu = await Promise.all(settings.menu.map(async ({ group, pages }) => ({
    group,
    pages: await Promise.all(pages.map(async slug => {
      const doc = site.docs.find(one => one.slug === slug);
      return doc ? { ...doc, markdown: forLanguages(site, await markdown(slug)), source: `docs/${slug}.md` } : readGuide(site, folder, slug, examples, used);
    })),
  })));
  site.pages = site.menu.flatMap(({ pages }) => pages);
  const written = [...site.docs.map(({ slug }) => slug), ...(await readdir(folder)).filter(file => file.endsWith('.md')).map(file => file.slice(0, -3))];
  const lost = written.filter(slug => !site.pages.some(one => one.slug === slug));
  if (lost.length) throw new Error(`The menu of ${site.name} in packages.json lacks ${lost.join(', ')}.`);
  for (const [language, all] of examples) {
    const unused = [...all.keys()].filter(name => !used.has(name));
    if (unused.length) throw new Error(`No guide of ${site.name} shows the ${LANGUAGES[language]} example ${unused.join(', ')}.`);
  }
  return site;
}

/** Writes the guides, the changelog and the coloured code of the home page into `out`. */
export default async function buildGuides(name, out, { root = here, settings = packages[name] } = {}) {
  const site = await readPages(settings, root);
  await mkdir(path.join(out, 'docs'), { recursive: true });

  for (const one of site.pages) {
    const { html, headings } = render(site, `docs/${one.slug}.md`, one.markdown);
    await writeFile(path.join(out, 'docs', `${one.slug}.html`), page(site, { ...one, body: html, headings }));
  }
  await writeFile(path.join(out, 'docs/index.html'), page(site, {
    slug: 'index',
    title: `${site.name} guides`,
    description: `All guides for ${site.name}, a free ${site.languages.length > 1 ? 'package for automated tests' : 'NuGet package for .NET tests'}: ${site.docs.slice(0, 3).map(d => d.nav).join(', ')} and more.`,
    body: site.menu.map(({ group, pages }) => `<h2>${escape(group)}</h2>\n<ul class="guide-list">\n${pages.map(d => `<li><a href="/docs/${d.slug}" data-testid="guide-${d.slug}">${escape(d.title)}</a><p>${escape(d.description)}</p></li>`).join('\n')}\n</ul>`).join('\n'),
    source: 'docs/index.md',
  }));
  await writeFile(path.join(out, 'changelog.html'), page(site, {
    slug: 'changelog',
    title: `${site.name} changelog`,
    description: `What changed in each version of the ${site.name} NuGet package for .NET.`,
    body: render(site, 'changelog.md', await readFile(path.join(root, site.repo, 'changelog.md'), 'utf8')).html,
    source: 'changelog.md',
  }));

  for (const asset of ['docs.css', 'copy.js', 'language.js']) await cp(path.join(here, asset), path.join(out, asset));
  const home = path.join(out, 'index.html');
  await writeFile(home, (await fillDemos(await readFile(home, 'utf8'), out)).replaceAll('{{version}}', site.ref.slice(1)).replace(/(<code class="language-(\w+)">)([\s\S]*?)<\/code>/g,
    (_, open, language, code) => `${open}${highlight(unescape(code), language)}</code>`));
}
