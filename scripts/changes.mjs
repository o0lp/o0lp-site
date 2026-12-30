// Finds the pages that a deployment changes, dates them in the sitemap, and tells the search engines behind IndexNow about them.
// Bing is one of those, and Copilot and other assistants search with it. Google reads only the dates.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Changes only with what a page says: not with its header, footer, scripts or test ids. */
export function fingerprint(html) {
  const text = html.replace(/\r\n/g, '\n');
  const parts = [/<title>[\s\S]*?<\/title>/, /<meta name="description"[^>]*>/, /<main[\s>][\s\S]*<\/main>/].map((part) => text.match(part)?.[0] ?? '');
  return createHash('sha256').update(parts.join('\n').replace(/\sdata-testid="[^"]*"/g, '')).digest('hex').slice(0, 16);
}

export const sitemap = (host, pages) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(pages).map(([path, { changed }]) => `  <url><loc>https://${host}${path}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;

/** Keeps the date of each page that says the same as before. A page without a known date gets none, because a wrong one is worse. */
export function compare(before, now, date) {
  const pages = {}, changed = [];
  for (const [path, { print }] of Object.entries(now)) {
    const old = before?.[path];
    const same = old?.print === print;
    if (!same) changed.push(path);
    const when = same ? old.changed : before ? date : undefined;
    pages[path] = { print, ...(when && { changed: when }) };
  }
  // A page that is gone is news too.
  for (const path of Object.keys(before ?? {})) if (!now[path]) changed.push(path);
  return { pages, changed };
}

/** Compares the built site with the one that is online, writes the dates into the built one, and returns the changed paths. */
export async function dateChanges({ host, out, get = fetch, date = new Date().toISOString() }) {
  const now = JSON.parse(await readFile(join(out, 'pages.json'), 'utf8'));
  let before;
  try {
    const response = await get(`https://${host}/pages.json`, { signal: AbortSignal.timeout(20_000), headers: { 'cache-control': 'no-cache' } });
    // A site that never had the file: every page is news once, and its date is unknown.
    if (response.status === 404) before = null;
    else if (!response.ok) throw new Error(`it answered ${response.status}`);
    else before = await response.json();
  } catch (error) {
    // A new address has no DNS record yet, so it ends here too. "null" makes the next deployment tell about all pages.
    console.log(`::warning::The pages of ${host} have no dates in the sitemap this time, because the ones online could not be read: ${error.message}`);
    await writeFile(join(out, 'pages.json'), 'null\n');
    return [];
  }
  const { pages, changed } = compare(before, now, date);
  await writeFile(join(out, 'pages.json'), `${JSON.stringify(pages)}\n`);
  await writeFile(join(out, 'sitemap.xml'), sitemap(host, pages));
  return changed;
}

/** https://www.indexnow.org/documentation, read on 2026-12-30. Free, and one message holds up to 10,000 addresses. */
export async function announce({ host, paths, key, post = fetch }) {
  try {
    const response = await post('https://api.indexnow.org/indexnow', {
      method: 'POST', signal: AbortSignal.timeout(20_000),
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: paths.map((path) => `https://${host}${path}`) }),
    });
    if (!response.ok) throw new Error(`it answered ${response.status}`);
    return `Told IndexNow about ${paths.length} changed page${paths.length === 1 ? '' : 's'} of ${host}.`;
  } catch (error) { return `::warning::IndexNow did not take the changed pages of ${host}: ${error.message}`; }
}
