// Serves every built site on this computer: http://home.localhost:4173, http://softly.localhost:4173 and so on.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { basename, extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, downloadRules, headers, loadSites, root } from './build.mjs';
import { standIn } from './local-accounts.mjs';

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

// A site with accounts gets a database in memory, and a page that stands in for Google and Apple.
const people = new Map();
const peopleOf = (site) => { if (!people.has(site.folder)) people.set(site.folder, standIn(`http://${site.folder}.localhost:${port}`, site.worker.vars, `http://localhost:${port}`)); return people.get(site.folder); };

const received = async (request) => { const body = Buffer.concat(await request.toArray()); return () => new Request(`http://${request.headers.host}${request.url}`, { method: request.method, headers: Object.entries(request.headers).filter(([name]) => ['origin', 'cookie', 'authorization', 'content-type'].includes(name)), ...(body.length && { body }) }); };
const send = async (response, said) => response.writeHead(said.status, { ...Object.fromEntries(said.headers), 'set-cookie': said.headers.getSetCookie() }).end(Buffer.from(await said.arrayBuffer()));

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
  if (!folder && request.url.startsWith('/stand-in/')) {
    const asked = await received(request);
    let said;
    for (const { answer } of people.values()) if (!(said?.status < 400)) said = await answer(asked());
    return void await send(response, said ?? new Response(null, { status: 404 }));
  }
  if (!site) {
    response.writeHead(folder ? 404 : 200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(sites.filter(({ redirect }) => !redirect).map((each) => `<p><a href="http://${each.folder}.localhost:${port}/">${each.host}</a></p>`).join(''));
    return;
  }
  if ('accounts' in site && /^\/(api|stand-in)\//.test(request.url)) {
    // Switched off, it answers as Cloudflare does: without a database and keys.
    const on = process.env.ACCOUNTS ? process.env.ACCOUNTS === 'on' : site.accounts, { env, answer } = on ? peopleOf(site) : { env: site.worker.vars, answer: () => null }, asked = await received(request);
    const worker = await import(pathToFileURL(join(root, 'dist/workers', `${folder}.js`)).href);
    await send(response, await answer(asked()) ?? await worker.default.fetch(asked(), env));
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
