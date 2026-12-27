// Fills in the header and footer that every page shares, and shows the downloads once there is a release.
// To announce a release, set "release" in site.json to its version. Until then the pages explain how to start the app from source.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { licenseSale } from '../../scripts/license-sale.mjs';

const links = [['guide', 'Guide'], ['construction-estimate-example', 'Example estimate']];

const header = (current, release) => `<header class="wrap top" data-testid="site-header">
      <a class="brand" href="/" data-testid="home-link"><img src="/icon.svg" alt="" width="36" height="36">Construction Estimator</a>
      <nav aria-label="Main" data-testid="site-nav">
        ${links.map(([page, text]) => `<a href="/${page}"${page === current ? ' aria-current="page"' : ''} data-testid="nav-${page}">${text}</a>`).join('\n        ')}
        <a href="https://github.com/o0lp/construction-estimator" data-testid="nav-github">GitHub</a>
        <a href="/download"${current === 'download' ? ' aria-current="page"' : ''} data-testid="nav-download">${release ? 'Download' : 'Get the app'}</a>
      </nav>
    </header>`;

const footer = `<footer class="deep band" data-testid="site-footer">
      <div class="wrap">
        <h2>Support the work</h2>
        <p>Construction Estimator is made by one independent developer. Sponsorship pays for the time, and is separate from a commercial license.</p>
        <!-- shared:support -->
        <nav class="more" aria-label="More" data-testid="footer-links">
          <a href="/download" data-testid="footer-download">Get the app</a>
          <a href="/guide" data-testid="footer-guide">Guide</a>
          <a href="https://github.com/o0lp/construction-estimator/blob/main/docs/ROADMAP.md" data-testid="footer-roadmap">Roadmap</a>
          <a href="https://github.com/o0lp/construction-estimator/issues" data-testid="footer-issues">Report a problem</a>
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
  if (site.release && !/^\d+\.\d+\.\d+$/.test(site.release)) throw new Error('"release" in sites/construction-estimator/site.json must look like 0.1.0, or be null.');
  for (const file of (await readdir(out)).filter((name) => name.endsWith('.html'))) {
    const html = fill(await readFile(join(out, file), 'utf8'), site.release);
    await writeFile(join(out, file), html.replace('<!-- app:license-sale -->', () => licenseSale(site, 'construction-estimator')));
  }
}
