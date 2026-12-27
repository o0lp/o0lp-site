// Fills in the header and footer that every page shares, and shows the downloads once there is a release.
// To announce a release, set "release" in site.json to its version. Until then the pages explain how to start the app from source.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { licenseSale } from '../../scripts/license-sale.mjs';

const links = [['guide', 'Guide'], ['import-openapi-and-postman', 'Import an API'], ['run-api-tests-in-ci', 'Run in CI']];

const header = (current, release) => `<header class="top" data-testid="site-header"><div class="wrap">
      <a class="brand" href="/" data-testid="home-link">Fetchly App</a>
      <nav aria-label="Main">
        ${links.map(([page, text]) => `<a href="/${page}"${page === current ? ' aria-current="page"' : ''} data-testid="nav-${page}">${text}</a>`).join('\n        ')}
        <a href="https://github.com/o0lp/fetchly-app" data-testid="nav-github">GitHub</a>
        <a class="button small" href="/download"${current === 'download' ? ' aria-current="page"' : ''} data-testid="nav-download">${release ? 'Download' : 'Get the app'}</a>
      </nav>
    </div></header>`;

const footer = `<footer class="band panel" data-testid="site-footer">
      <div class="wrap foot">
        <div>
          <h2>Support Fetchly App</h2>
          <p>One independent developer builds this. Sponsorship pays for the time, and is separate from a commercial license.</p>
          <!-- shared:support -->
        </div>
        <nav aria-label="More" data-testid="footer-links">
          <a href="/download" data-testid="footer-download">Get the app</a>
          <a href="/guide" data-testid="footer-guide">Guide</a>
          <a href="https://github.com/o0lp/fetchly-app/blob/main/changelog.md" data-testid="footer-changelog">What’s new</a>
          <a href="https://github.com/o0lp/fetchly-app/issues" data-testid="footer-issues">Report a problem</a>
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
  if (site.release && !/^\d+\.\d+\.\d+$/.test(site.release)) throw new Error('"release" in sites/fetchly-app/site.json must look like 0.2.0, or be null.');
  for (const file of (await readdir(out)).filter((name) => name.endsWith('.html'))) {
    const html = fill(await readFile(join(out, file), 'utf8'), site.release);
    await writeFile(join(out, file), html.replace('<!-- app:license-sale -->', () => licenseSale(site, 'fetchly-app')));
  }
}
