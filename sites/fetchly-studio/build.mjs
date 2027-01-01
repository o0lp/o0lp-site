// Fills in the header, the footer and the menu of the guide, and shows the downloads once there is a release.
// "runner" in site.json is the version of the command line for build servers. Newer ones need a Pro key, so it stays at 0.2.1 until keys are sold.
// To announce a release, set "release" in site.json to its version. Until then the pages say that the download is on its way.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { licenseSale } from '../../scripts/license-sale.mjs';
import { fillDemos } from '../../scripts/demo.mjs';

const links = [['features', 'Features'], ['guide', 'Guide'], ['run-api-tests-in-ci', 'Run in CI'], ['pricing', 'Pricing']];

// The guide, in reading order. The app opens these addresses (HelpTopics.cs in o0lp/fetchly-app), so never rename or remove one.
export const topics = [
  ['guide', 'Getting started', 'Import an API, make a test, sign in and run everything'],
  ['guide/import', 'Import an API', 'OpenAPI, Swagger, Postman and cURL'],
  ['guide/write-tests', 'Let the app write tests', 'Test cases from your API definition'],
  ['guide/record', 'Record tests', 'Click through your application, and get the tests'],
  ['guide/requests', 'Write a request', 'Address, headers, JSON, forms and uploads'],
  ['guide/sign-in', 'Sign in to an API', 'Tokens, passwords, API keys and OAuth'],
  ['guide/shared-steps', 'Sign in with several requests', 'Azure AD B2C, sessions, cookies and redirects'],
  ['guide/checks', 'Add checks', 'Every check type, with examples'],
  ['guide/captures', 'Use a value in the next test', 'Take an id or token from a response'],
  ['guide/options', 'Data tables, retries and tags', 'Many values, slow systems and groups of tests'],
  ['guide/environments', 'Environments and variables', 'Switch servers and keep secrets out'],
  ['guide/settings-files', 'Settings files', 'Values of each environment in .env, JSON or YAML'],
  ['guide/results', 'Run tests and read results', 'Run one or all, and find out why one failed'],
  ['guide/coverage', 'Coverage and changes', 'What has no test, and what is new in the API'],
  ['guide/history', 'Run history', 'Tests that newly fail, are unstable or became slow'],
  ['guide/performance', 'Test performance', 'Many users, time limits and how much is too much'],
  ['guide/projects', 'Save and organize tests', 'Save, share, reorder, find and copy'],
  ['guide/reports', 'Make a report', 'HTML for people, JUnit for tools'],
  ['guide/ci-setup', 'Set up CI/CD', 'A pipeline for ten build systems, or one request'],
  ['guide/tests-as-code', 'Save tests as code', 'A project in C#, Python, TypeScript or Java'],
  ['run-api-tests-in-ci', 'Run tests in CI', 'The command line and GitHub Actions'],
  ['guide/shortcuts', 'Keyboard shortcuts', 'Work without the mouse'],
  ['guide/updates', 'Update the app', 'Get a newer version, or switch the check off'],
  ['guide/problems', 'Solve a problem', 'What the messages mean and what to do'],
];
const id = (page) => page.split('/').at(-1);

const topicMenu = (current) => `<nav class="toc" aria-label="Guides" data-testid="guide-topics"><h2>Guides</h2><ul>${topics
  .map(([page, text]) => `<li><a href="/${page}"${id(page) === current ? ' aria-current="page"' : ''} data-testid="topic-${id(page)}">${text}</a></li>`).join('')}</ul></nav>`;

const topicList = `<ul class="topics" data-testid="all-topics">${topics.slice(1)
  .map(([page, text, detail]) => `<li><a href="/${page}" data-testid="open-${id(page)}">${text}</a><span>${detail}</span></li>`).join('')}</ul>`;

const nextTopic = (current) => {
  const next = topics[topics.findIndex(([page]) => id(page) === current) + 1];
  return next ? `<p class="next"><a href="/${next[0]}" data-testid="next-guide">Next: ${next[1]}</a></p>` : '';
};

const header = (current, release) => `<header class="top" data-testid="site-header"><div class="wrap">
      <a class="brand" href="/" data-testid="home-link">Fetchly App</a>
      <nav aria-label="Main">
        ${links.map(([page, text]) => `<a href="/${page}"${page === current ? ' aria-current="page"' : ''} data-testid="nav-${page}">${text}</a>`).join('\n        ')}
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
          <a href="/features" data-testid="footer-features">Features</a>
          <a href="/import-openapi-and-postman" data-testid="footer-import">Import an API</a>
          <a href="/guide" data-testid="footer-guide">Guide</a>
          <a href="/what-to-test-in-an-api" data-testid="footer-what-to-test">What to test in an API</a>
          <a href="/faq" data-testid="footer-faq">Questions</a>
          <a href="/whats-new" data-testid="footer-changelog">What’s new</a>
          <a href="https://o0lp.com/contact?about=fetchly-studio&amp;kind=bug" data-testid="footer-issues">Report a problem</a>
          <a href="/license" data-testid="footer-license">License</a>
          <a href="/pricing" data-testid="footer-pricing">Pricing</a>
          <a href="/terms" data-testid="footer-terms">Terms of sale</a>
          <a href="/refunds" data-testid="footer-refunds">Refund policy</a>
        </nav>
        <!-- shared:footer -->
      </div>
    </footer>`;

export function fill(html, release, runner = release) {
  return html
    .replace(/<!-- if:release -->([\s\S]*?)(?:<!-- else -->([\s\S]*?))?<!-- end -->/g, (_, released, waiting = '') => release ? released : waiting)
    .replaceAll('<!-- version -->', release ?? '')
    .replaceAll('<!-- runner -->', runner ?? '')
    .replace(/<!-- app:header(?: ([\w-]+))? -->/, (_, current) => header(current, release))
    .replace(/<!-- guide:topics ([\w-]+) -->/, (_, current) => topicMenu(current))
    .replace('<!-- guide:list -->', () => topicList)
    .replace(/<!-- guide:next ([\w-]+) -->/, (_, current) => nextTopic(current))
    .replace('<!-- app:footer -->', () => footer);
}

export default async function ({ out, site }) {
  if (site.release && !/^\d+\.\d+\.\d+$/.test(site.release)) throw new Error('"release" in sites/fetchly-studio/site.json must look like 0.2.0, or be null.');
  for (const file of (await readdir(out, { recursive: true })).filter((name) => name.endsWith('.html'))) {
    const html = fill(await readFile(join(out, file), 'utf8'), site.release, site.runner);
    await writeFile(join(out, file), await fillDemos(html.replace('<!-- app:license-sale -->', () => licenseSale(site, 'fetchly-studio')), out));
  }
}
