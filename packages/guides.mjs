// Turns the documentation of the package repositories into the guide pages of their sites.
// packages/<name>/ holds a copy of each repository's guides from the release in packages.json. See packages/README.md.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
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
const languages = { shell: 'bash', sh: 'bash', powershell: 'bash', csharp: 'csharp', xml: 'xml', json: 'json' };
const highlight = (code, language) =>
  languages[language] ? hljs.highlight(code, { language: languages[language] }).value : escape(code);
// The same rule as GitHub, so that links to a heading work in both places.
const slugify = text => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

/** Turns a link in the repository into one that works on the site. */
function resolveLink(site, from, href) {
  if (/^(https?:|mailto:|#)/.test(href)) {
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
  const doc = site.docs.find(d => `docs/${d.slug}.md` === file);
  if (doc) return `/docs/${doc.slug}${suffix}`;
  return `https://github.com/o0lp/${site.repo}/blob/${site.ref}/${file}${suffix}`;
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
      code({ text, lang }) {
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

function page(site, { slug, title, description, body, headings = [], source }) {
  const link = (href, text, id) =>
    `<li><a href="${href}" data-testid="nav-${id}"${id === slug ? ' aria-current="page"' : ''}>${text}</a></li>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | ${site.name}</title>
<meta name="description" content="${escape(description)}">
<link rel="stylesheet" href="/docs.css">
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
<nav class="docs-nav" aria-label="Guides" data-testid="docs-nav">
<ul>
${[link('/docs', 'All guides', 'index'), ...site.docs.map(d => link(`/docs/${d.slug}`, d.nav, d.slug)), link('/changelog', 'Changelog', 'changelog')].join('\n')}
</ul>
</nav>
<main id="main" data-testid="main-content">
<h1>${escape(title)}</h1>
${headings.length > 2 ? `<nav class="toc" aria-label="On this page" data-testid="page-contents"><ul>\n${headings.map(h => `<li><a href="#${h.id}" data-testid="contents-${h.id}">${h.html}</a></li>`).join('\n')}\n</ul></nav>\n` : ''}${body}
<p class="source"><a href="https://github.com/o0lp/${site.repo}/blob/${source === 'changelog.md' ? 'main' : site.ref}/${source}" data-testid="source-link">See this page on GitHub</a>. It describes ${site.name} ${site.ref.slice(1)}.</p>
</main>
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

/** Writes the guides, the changelog and the coloured code of the home page into `out`. */
export default async function buildGuides(name, out) {
  const site = packages[name];
  const markdown = file => readFile(path.join(here, name, path.basename(file)), 'utf8');
  await mkdir(path.join(out, 'docs'), { recursive: true });

  for (const doc of site.docs) {
    const source = `docs/${doc.slug}.md`;
    const { html, headings } = render(site, source, (await markdown(source)).replace(/^\[Guide index\]\(index\.md\)\n/m, ''));
    await writeFile(path.join(out, 'docs', `${doc.slug}.html`), page(site, { ...doc, body: html, headings, source }));
  }
  await writeFile(path.join(out, 'docs/index.html'), page(site, {
    slug: 'index',
    title: `${site.name} guides`,
    description: `All guides for ${site.name}, a free NuGet package for .NET tests: ${site.docs.slice(0, 3).map(d => d.nav).join(', ')} and more.`,
    body: `<ul class="guide-list">\n${site.docs.map(d => `<li><a href="/docs/${d.slug}" data-testid="guide-${d.slug}">${escape(d.title)}</a><p>${escape(d.description)}</p></li>`).join('\n')}\n</ul>`,
    source: 'docs/index.md',
  }));
  await writeFile(path.join(out, 'changelog.html'), page(site, {
    slug: 'changelog',
    title: `${site.name} changelog`,
    description: `What changed in each version of the ${site.name} NuGet package for .NET.`,
    body: render(site, 'changelog.md', await markdown('changelog.md')).html,
    source: 'changelog.md',
  }));

  for (const asset of ['docs.css', 'copy.js']) await cp(path.join(here, asset), path.join(out, asset));
  const home = path.join(out, 'index.html');
  await writeFile(home, (await fillDemos(await readFile(home, 'utf8'), out)).replaceAll('{{version}}', site.ref.slice(1)).replace(/(<code class="language-(\w+)">)([\s\S]*?)<\/code>/g,
    (_, open, language, code) => `${open}${highlight(unescape(code), language)}</code>`));
}
