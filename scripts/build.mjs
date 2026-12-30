// Turns each folder in sites/ into static files in dist/<name>/, with a Cloudflare configuration in dist/workers/.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { checkPage, checkSite, checkTour } from './check.mjs';
import { fingerprint, sitemap } from './changes.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
const at = (...parts) => join(root, ...parts);
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const escape = (text) => text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

/** "guides/index.html" is served at /guides, and "guides/first.html" at /guides/first. */
export const pagePath = (file) => `/${file.split(sep).join('/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`;

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  // no-transform keeps Cloudflare from adding its own analytics script.
  'Cache-Control': 'public, max-age=0, must-revalidate, no-transform',
};
const GOOGLE = 'https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com';
const FRAMES = "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
// AdSense loads from addresses that Google doesn't publish and changes without notice, so a site with ads can't list them.
const policy = (ads) => ads ? FRAMES
  : `default-src 'self'; script-src 'self' ${GOOGLE}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com ${GOOGLE}; connect-src 'self' ${GOOGLE}; media-src 'self' blob:; frame-src https://www.youtube-nocookie.com; ${FRAMES}`;

export const headers = (site) => ({ ...SECURITY, 'Content-Security-Policy': policy(site.ads) });

/** Puts logo.svg into the page in place of the picture beside the name. Its colors are the custom properties of the page, so it follows the theme. */
export function withLogo(html, logo) {
  const picture = /(<a class="brand"[^>]*>)<img src="\/icon\.svg" alt="" (width="\d+" height="\d+")>/;
  if (!picture.test(html)) throw new Error('A site with a logo.svg needs <img src="/icon.svg" alt="" width="…" height="…"> beside its name on every page.');
  return html.replace(picture, (_, link, size) => `${link}${logo.trim().replace('<svg', `<svg aria-hidden="true" data-testid="logo" ${size}`)}`);
}

/** The contact page, with this site already chosen. */
export const contactLink = ({ folder, host }) => `https://o0lp.com/contact${host === 'o0lp.com' ? '' : `?about=${folder}`}`;

/** Files that are too large for a static site have an address here that leads to a release on GitHub. A rule for static files does that, so it is free and runs no code. */
export function downloadRules({ folder, downloads }) {
  if (!downloads) return [];
  const { repository, tag, files, older = {} } = downloads;
  if (!/^o0lp\/[\w-]+$/.test(repository ?? '') || !/^[\w.-]+$/.test(tag ?? '') || !files?.length || !files.every((file) => /^[\w.-]+$/.test(file))) throw new Error(`"downloads" in sites/${folder}/site.json needs a "repository" of o0lp, a "tag" and the names of the "files".`);
  // Builds of other people ask for a file by its version, so it stays after a newer release.
  return [[tag, files], ...Object.entries(older)].flatMap(([release, names]) => names.map((file) => ({ from: `/download/${file}`, to: `https://github.com/${repository}/releases/download/${release}/${file}` })));
}

/** Only the pages in "fullScreenAds", and those below them, may ever show an ad that fills the screen. See docs/google.md. */
export const fullScreenAds = (site, path) => (site.fullScreenAds ?? []).some((start) => path === start || path.startsWith(`${start}/`));

function fill(html, { site, config, file, tour }) {
  const start = tour && file === 'index.html';
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1].trim();
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const missing = file === '404.html';
  const url = `https://${site.host}${pagePath(file)}`;
  const head = (options) => {
    const ads = site.ads && !missing && !/\bads=off\b/.test(options);
    return [
      missing ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="${escape(site.name)}">`,
      `<meta property="og:title" content="${title?.replaceAll('"', '&quot;')}">`,
      `<meta property="og:description" content="${description}">`,
      missing ? '' : `<meta property="og:url" content="${url}">`,
      `<meta property="og:image" content="https://${site.host}/social.png">`,
      '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
      '<meta name="twitter:card" content="summary_large_image">',
      `<meta name="theme-color" content="${site.themeColor}">`,
      // Google's results show no SVG icons (developers.google.com/search/docs/appearance/favicon-in-search, 2026-12-28).
      '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">',
      // The name above the address in Google's results. It reads this from the start page only.
      file === 'index.html' && !/"@type":\s*"WebSite"/.test(html) ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url }).replaceAll('<', '\\u003c')}</script>` : '',
      config.adsensePublisherId && site.ads ? `<meta name="google-adsense-account" content="${config.adsensePublisherId}">` : '',
      `<script src="/shared/site.js" data-ads="${ads}"${ads && fullScreenAds(site, pagePath(file)) ? ' data-full-screen-ads="true"' : ''} defer></script>`,
      start ? '<script src="/tour.js" type="module"></script>' : '',
      '<script src="/shared/ready.js" type="module"></script>',
    ].filter(Boolean).join('\n    ');
  };
  return html
    // Every page has these, so they get their test ids here unless the page chose its own.
    .replace(/<h1(?=[\s>])(?![^>]*\sdata-testid=)/, '<h1 data-testid="page-title"')
    .replace(/<nav(?=\s)(?![^>]*\sdata-testid=)([^>]*\saria-label="([^"]+)")/g, (_, rest, label) => `<nav data-testid="${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-nav"${rest}`)
    .replace(/<!-- shared:head( [^>]*)? -->/, (_, options = '') => head(options))
    .replace('<!-- shared:support -->', () => `<div class="shared-support" data-testid="support-links"><a class="shared-support-sponsor" href="${config.sponsor}" data-testid="github-sponsors">Sponsor on GitHub</a> <a class="shared-support-coffee" href="${config.coffee}" data-testid="buy-me-a-coffee">Buy me a coffee</a></div>`)
    .replace('<!-- shared:footer -->', () => `<nav class="shared-footer" aria-label="Site" data-testid="site-links">${site.disclaimer ? `<p class="shared-disclaimer" data-testid="disclaimer">${escape(site.disclaimer)}</p>` : ''}<a href="https://o0lp.com/" data-testid="all-projects-link">${site.host === 'o0lp.com' ? 'o0lp.com' : 'More from o0lp'}</a> <a href="${contactLink(site)}" data-testid="contact-link">Contact and feedback</a> <a href="https://o0lp.com/legal${site.legal ? `#${site.legal}` : ''}" data-testid="legal-link">Legal and disclaimers</a> <a href="https://o0lp.com/privacy" data-testid="privacy-link">Privacy policy</a> <button type="button" data-privacy-choices data-testid="privacy-choices">Privacy choices</button>${start ? ' <button type="button" id="tour" data-tour data-testid="tour-start">Take the tour</button>' : ''}<p class="shared-copyright" data-testid="copyright">© 2026 o0lp</p></nav>`);
}

export async function loadSites() {
  const names = (await readdir(at('sites'), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();
  return Promise.all(names.map(async (name) => ({ folder: name, ...await json(at('sites', name, 'site.json')) })));
}

export async function build() {
  const config = await json(at('config.json'));
  if (config.adsensePublisherId && !/^ca-pub-\d{16}$/.test(config.adsensePublisherId)) throw new Error('adsensePublisherId in config.json must look like ca-pub-0000000000000000.');
  const sites = await loadSites();
  await rm(at('dist'), { recursive: true, force: true });
  await mkdir(at('dist/workers'), { recursive: true });
  // Code that more than one server uses. A worker.js imports it from ./server/.
  await cp(at('server'), at('dist/workers/server'), { recursive: true });
  const problems = [];

  for (const site of sites) {
    const source = at('sites', site.folder);
    const out = at('dist', site.folder);
    const worker = {
      name: `o0lp-${site.folder}`,
      compatibility_date: '2026-12-01',
      workers_dev: false,
      preview_urls: false,
      routes: [{ pattern: site.host, custom_domain: true }],
    };

    if (site.redirect) {
      // A rule for static files instead of code, so that it is free however many visitors come. It keeps the path and the query.
      await mkdir(out, { recursive: true });
      await writeFile(join(out, '_redirects'), `/* https://${site.redirect}/:splat 301\n`);
      await writeFile(at('dist/workers', `${site.folder}.json`), JSON.stringify({ ...worker, assets: { directory: `../${site.folder}` } }, null, 2));
      continue;
    }

    await cp(source, out, { recursive: true, filter: (path) => !['site.json', 'build.mjs', 'worker.js', 'logo.svg', 'tour.json'].includes(relative(source, path)) });
    // A site can make some of its own files, such as guides from Markdown.
    if (existsSync(join(source, 'build.mjs'))) await (await import(pathToFileURL(join(source, 'build.mjs')).href)).default({ source, out, root, site, sites, config });

    await mkdir(join(out, 'shared'), { recursive: true });
    for (const file of ['site.css', 'ready.js', 'demo.js']) await cp(at('shared', file), join(out, 'shared', file));
    const script = await readFile(at('shared/site.js'), 'utf8');
    await writeFile(join(out, 'shared/site.js'), script.replace('__ANALYTICS_ID__', config.analyticsId).replace('__PUBLISHER_ID__', config.adsensePublisherId));

    // Installed copies of the desktop apps read this to tell people about a newer version, so never rename it or change its shape.
    // "release" is only set once the downloads are there, so nobody hears about a version too early.
    if (site.release) await writeFile(join(out, 'version.json'), `${JSON.stringify({ version: site.release })}\n`);

    const rules = downloadRules(site);
    if (rules.length) await writeFile(join(out, '_redirects'), rules.map(({ from, to }) => `${from} ${to} 302\n`).join(''));

    // The tour of the start page. See docs/tour.md.
    const tour = existsSync(join(source, 'tour.json')) ? await json(join(source, 'tour.json')) : null;
    if (tour) {
      for (const file of ['tour.js', 'tour.css']) await cp(at('shared', file), join(out, 'shared', file));
      await writeFile(join(out, 'tour.js'), `import { siteTour } from '/shared/tour.js';\nsiteTour(${JSON.stringify(tour)});\n`);
    }

    const files = (await readdir(out, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => relative(out, join(entry.parentPath, entry.name)));
    const logo = existsSync(join(source, 'logo.svg')) ? await readFile(join(source, 'logo.svg'), 'utf8') : '';
    const pages = [];
    for (const file of files.filter((name) => name.endsWith('.html')).sort()) {
      const written = await readFile(join(out, file), 'utf8');
      const before = logo ? withLogo(written, logo) : written;
      const html = fill(before, { site, config, file, tour });
      await writeFile(join(out, file), html);
      if (tour && file === 'index.html') problems.push(...checkTour(tour, html).map((problem) => `sites/${site.folder}/tour.json: ${problem}`));
      const page = { file, path: pagePath(file), html };
      problems.push(...checkPage(before, page).map((problem) => `sites/${site.folder}/${file}: ${problem}`));
      pages.push(page);
    }
    problems.push(...checkSite(pages, [...files.map((file) => file.split(sep).join('/')), ...rules.map(({ from }) => from.slice(1))]).map((problem) => `sites/${site.folder}: ${problem}`));

    const listed = pages.filter(({ file, html }) => file !== '404.html' && !/<meta name="robots" content="[^"]*noindex/.test(html));
    // The deployment adds the day on which each page last changed. See scripts/changes.mjs.
    const pagesNow = Object.fromEntries(listed.map(({ path, html }) => [path, { print: fingerprint(html) }]));
    await writeFile(join(out, 'pages.json'), `${JSON.stringify(pagesNow)}\n`);
    await writeFile(join(out, 'sitemap.xml'), sitemap(site.host, pagesNow));
    // Proves to Bing and the others behind IndexNow that a message about a changed page is ours. It is public, not a secret.
    await writeFile(join(out, `${config.indexNowKey}.txt`), config.indexNowKey);
    await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: https://${site.host}/sitemap.xml\n`);
    // Google reads ads.txt only at the main domain. It covers the subdomains, so a site at a domain of its own needs one too.
    // app-ads.txt is the same for the ads in apps. AdMob and AdSense have one publisher ID.
    const ownDomain = site.host === 'o0lp.com' || (site.ads && !site.host.endsWith('.o0lp.com'));
    if (ownDomain && config.adsensePublisherId) for (const name of ['ads.txt', 'app-ads.txt']) await writeFile(join(out, name), `google.com, ${config.adsensePublisherId.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
    await writeFile(join(out, '_headers'), `/*\n${Object.entries(headers(site)).map(([name, value]) => `  ${name}: ${value}`).join('\n')}\n`);
    const assets = { directory: `../${site.folder}`, not_found_handling: '404-page', html_handling: 'drop-trailing-slash' };
    // Only addresses under /api/ run code. Pages stay static files, which are free to serve.
    const code = existsSync(join(source, 'worker.js')) ? { main: `${site.folder}.js`, ...site.worker } : null;
    if (code) {
      await cp(join(source, 'worker.js'), at('dist/workers', code.main));
      Object.assign(assets, { binding: 'ASSETS', run_worker_first: ['/api/*'] });
    }
    await writeFile(at('dist/workers', `${site.folder}.json`), JSON.stringify({ ...worker, ...code, assets }, null, 2));
    console.log(`${site.host}: ${listed.length} page${listed.length === 1 ? '' : 's'}`);
  }

  if (problems.length) throw new Error(`Fix these pages:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  return sites;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build().catch((error) => { console.error(error.message); process.exitCode = 1; });
