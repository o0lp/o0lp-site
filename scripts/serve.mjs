// Serves every built site on this computer: http://home.localhost:4173, http://softly.localhost:4173 and so on.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { basename, extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, downloadRules, headers, loadSites, root } from './build.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const port = Number(process.env.PORT ?? 4173);
// A page that fails its checks is still served, so you can look at it while you fix it.
const refresh = async () => { await build().catch((error) => console.error(error.message)); return loadSites(); };
let sites = await refresh();

if (process.argv.includes('--watch')) {
  let timer;
  for (const folder of ['sites', 'packages', 'shared', 'config.json']) {
    watch(join(root, folder), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(async () => { sites = await refresh(); }, 200);
    });
  }
}

const isFile = (path) => stat(path).then((info) => info.isFile(), () => false);

createServer(async (request, response) => {
  const folder = request.headers.host.match(/^(.+)\.localhost/)?.[1];
  const site = sites.find((candidate) => candidate.folder === folder);
  if (site?.redirect) {
    // Follows the same rule as the deployed site: "/* https://example.com/:splat 301".
    const [, target, status] = (await readFile(join(root, 'dist', folder, '_redirects'), 'utf8')).trim().split(' ');
    response.writeHead(Number(status), { location: target.replace('/:splat', request.url) });
    response.end();
    return;
  }
  if (!site) {
    response.writeHead(folder ? 404 : 200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(sites.filter(({ redirect }) => !redirect).map((each) => `<p><a href="http://${each.folder}.localhost:${port}/">${each.host}</a></p>`).join(''));
    return;
  }
  if (request.url.startsWith('/api/') && await isFile(join(root, 'dist/workers', `${folder}.js`))) {
    // Runs the same code as the deployed site. Mail is only printed here, and nobody is limited.
    const worker = await import(pathToFileURL(join(root, 'dist/workers', `${folder}.js`)).href);
    const env = { CONTACT_EMAIL: 'you@example.com', PER_VISITOR: { limit: async () => ({ success: true }) }, MESSAGES: { idFromName: () => '', get: () => ({ fetch: async () => Response.json({ refused: null }) }) }, EMAIL: { send: async (message) => console.log('Mail:', message) } };
    const body = ['GET', 'HEAD'].includes(request.method) ? undefined : Buffer.concat(await request.toArray());
    const answer = await worker.default.fetch(new Request(`http://${site.host}${request.url}`, { method: request.method, headers: { 'content-type': request.headers['content-type'] ?? '' }, body }), env);
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    response.end(Buffer.from(await answer.arrayBuffer()));
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405).end();
    return;
  }
  const base = join(root, 'dist', site.folder);
  const address = new URL(request.url, 'http://localhost');
  // Cloudflare gives each page one address and redirects the others, as html_handling in build.mjs asks for.
  const plain = address.pathname.replace(/(\/index)?\.html$|\/index$/, '').replace(/(?<!^)\/$/, '') || '/';
  if (plain !== address.pathname && (await isFile(join(base, `${plain}.html`)) || await isFile(join(base, plain, 'index.html')))) {
    response.writeHead(307, { location: plain + address.search });
    response.end();
    return;
  }
  const download = downloadRules(site).find(({ from }) => from === address.pathname);
  if (download) {
    response.writeHead(302, { location: download.to });
    response.end();
    return;
  }
  const path = normalize(decodeURIComponent(address.pathname));
  const candidates = [path, `${path}.html`, join(path, 'index.html')].map((name) => join(base, name)).filter((name) => name.startsWith(base));
  let found;
  // Cloudflare reads these two and doesn't publish them.
  if (!['_headers', '_redirects'].includes(basename(path))) for (const candidate of candidates) if (!found && await isFile(candidate)) found = candidate;
  const file = found ?? join(base, '404.html');
  response.writeHead(found ? 200 : 404, { ...headers(site), 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  response.end(request.method === 'HEAD' ? undefined : await readFile(file));
}).listen(port, () => console.log(sites.filter(({ redirect }) => !redirect).map(({ folder }) => `http://${folder}.localhost:${port}`).join('\n')));
