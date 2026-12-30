// Fills in the header and footer that every page shares, and shows the downloads once there is a release.
// To announce a release, set "release" in site.json to its version. Until then the pages say that the download is on its way.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { licenseSale } from '../../scripts/license-sale.mjs';
import { fillDemos } from '../../scripts/demo.mjs';

const links = [['guide', 'Guide'], ['construction-estimate-example', 'Example estimate'], ['pricing', 'Pricing']];

// Every page of the guide, in reading order. The app links to these addresses, so never rename or remove one.
// "index" is /guide, and "project" is /guide/project. The texts are the same as the links in the app.
export const guide = [
  ['Start', [['index', 'How to make your first estimate'], ['project', 'How to set up a project']]],
  ['Price the work', [['estimate', 'How to enter items and prices'], ['inputs', 'How to build a price from crews and materials'], ['crews', 'How to set up crews and hourly rates'], ['assemblies', 'How to use assemblies'], ['library', 'How to use your library'], ['spreadsheets', 'How to import and export a spreadsheet'], ['takeoff', 'How to measure a drawing'], ['sources', 'How to record quotes and other sources'], ['price-lists', 'How to use a supplier’s price list']]],
  ['Finish the price', [['markups', 'How to add tax, overhead and profit'], ['scope', 'How to describe scope and alternates'], ['checks', 'How to read the checks'], ['reports', 'How to make a report or proposal'], ['bid', 'How to make a bid PDF for your client'], ['contract', 'How to make change orders and invoices'], ['revisions', 'How to use revisions'], ['job-costs', 'How to compare a job with its estimate']]],
  ['The app', [['files', 'How to save, share and recover projects'], ['sharing', 'How to work on a project together'], ['themes', 'How to change the theme'], ['updates', 'How to update the app'], ['shortcuts', 'Keyboard shortcuts']]],
];
const guidePages = guide.flatMap(([, pages]) => pages);
const guidePath = (page) => page === 'index' ? '/guide' : `/guide/${page}`;

const topics = (prefix, current) => guide.map(([group, pages]) => `<div><h3>${group}</h3><ul>${pages.filter(([page]) => page !== current || prefix === 'guide').map(([page, text]) => `<li><a href="${guidePath(page)}"${page === current ? ' aria-current="page"' : ''} data-testid="${prefix}-${page}">${text}</a></li>`).join('')}</ul></div>`).join('\n        ');

/** Puts the text of a guide page into the page that all of them share. */
export function guidePage(source, name) {
  const [, title, description, heading, body] = source.replaceAll('\r\n', '\n').match(/^<!-- guide:page\ntitle: (.+)\ndescription: (.+)\nheading: (.+)\n-->\n([\s\S]+)$/) ?? [];
  const place = guidePages.findIndex(([page]) => page === name);
  if (!body || place < 0) throw new Error(`sites/bidcarver/guide/${name}.html needs its title, description and heading at the top, and a place in the list in build.mjs.`);
  const next = guidePages[place + 1];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="preload" href="/fonts/barlow-condensed-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/styles.css">
    <!-- shared:head -->
  </head>
  <body>
    <a class="skip" href="#main" data-testid="skip-link">Skip to content</a>
    <!-- app:header guide -->
    <div class="paper band"><div class="wrap guide">
      <main id="main" class="article" data-testid="main-content">
      <h1>${heading}</h1>
      ${body.trim().replace('<!-- guide:topics -->', () => `<div class="topics" data-testid="topics">${topics('topic', name)}</div>`)}
      ${next ? `<p class="next">Next: <a href="${guidePath(next[0])}" data-testid="next-page">${next[1]}</a></p>` : ''}
      </main>
      <nav class="guide-nav" aria-label="Guide" data-testid="guide-nav">
        ${topics('guide', name)}
      </nav>
    </div></div>
    <!-- app:footer -->
  </body>
</html>
`;
}

const header = (current, release) => `<header class="wrap top" data-testid="site-header">
      <a class="brand" href="/" data-testid="home-link"><img src="/icon.svg" alt="" width="36" height="36">Bidcarver</a>
      <nav aria-label="Main" data-testid="site-nav">
        ${links.map(([page, text]) => `<a href="/${page}"${page === current ? ' aria-current="page"' : ''} data-testid="nav-${page}">${text}</a>`).join('\n        ')}
        <a class="cta" href="/download"${current === 'download' ? ' aria-current="page"' : ''} data-testid="nav-download">${release ? 'Download' : 'Get the app'}</a>
      </nav>
    </header>`;

const footer = `<footer class="deep band" data-testid="site-footer">
      <div class="wrap">
        <h2>Support the work</h2>
        <p>Bidcarver is made by one independent developer. Sponsorship pays for the time, and is separate from a commercial license.</p>
        <!-- shared:support -->
        <nav class="more" aria-label="More" data-testid="footer-links">
          <a href="/download" data-testid="footer-download">Get the app</a>
          <a href="/guide" data-testid="footer-guide">Guide</a>
          <a href="/markup-vs-margin" data-testid="footer-margin">Markup and margin</a>
          <a href="/labor-cost-per-hour" data-testid="footer-labor">Cost of an hour of labor</a>
          <a href="/whats-new" data-testid="footer-whats-new">What’s new</a>
          <a href="https://o0lp.com/contact?about=bidcarver&amp;kind=bug" data-testid="footer-issues">Report a problem</a>
          <a href="/license" data-testid="footer-license">License</a>
        </nav>
        <!-- shared:footer -->
      </div>
    </footer>`;

export function fill(html, release) {
  return html
    .replace(/<!-- if:release -->([\s\S]*?)(?:<!-- else -->([\s\S]*?))?<!-- end -->/g, (_, released, waiting = '') => release ? released : waiting)
    .replaceAll('<!-- version -->', release ?? '')
    .replace(/<!-- app:header(?: ([\w-]+))? -->/, (_, current) => header(current, release))
    .replace('<!-- app:footer -->', () => footer);
}

export default async function ({ out, site }) {
  if (site.release && !/^\d+\.\d+\.\d+$/.test(site.release)) throw new Error('"release" in sites/bidcarver/site.json must look like 0.1.0, or be null.');
  const written = (await readdir(join(out, 'guide'))).map((file) => file.replace('.html', ''));
  const missing = guidePages.filter(([page]) => !written.includes(page));
  if (missing.length) throw new Error(`sites/bidcarver/guide needs ${missing.map(([page]) => `${page}.html`).join(', ')}, because the app links there.`);
  for (const page of written) await writeFile(join(out, 'guide', `${page}.html`), guidePage(await readFile(join(out, 'guide', `${page}.html`), 'utf8'), page));
  for (const file of (await readdir(out, { recursive: true })).filter((name) => name.endsWith('.html'))) {
    const html = fill(await readFile(join(out, file), 'utf8'), site.release);
    await writeFile(join(out, file), await fillDemos(html.replace('<!-- app:license-sale -->', () => licenseSale(site, 'bidcarver')), out));
  }
}
