// Tells IndexNow about changed pages of the sites that other repositories publish. The deployment here tells about our own.
// They can't all do it themselves: Cloudflare publishes some of them, and nothing of ours runs after that.
// Each of them has /pages.json, which scripts/changes.mjs describes. What was told before is kept in the file named as the argument.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { announce, compare } from './changes.mjs';

/** Returns what is known now, and whether that is new. A site that can't be read or was refused stays as it was, so the next run tries again. */
export async function announceOthers({ hosts, key, told, get = fetch, post = fetch, say = console.log }) {
  const now = { ...told };
  let news = false;
  const read = async (address) => {
    const response = await get(address, { signal: AbortSignal.timeout(20_000), headers: { 'cache-control': 'no-cache' } });
    if (!response.ok) throw new Error(`it answered ${response.status}`);
    return response.text();
  };
  for (const host of hosts) {
    let pages;
    try {
      pages = JSON.parse(await read(`https://${host}/pages.json`));
      if (!pages || typeof pages !== 'object' || !Object.keys(pages).length) throw new Error('it has no pages in it');
      if ((await read(`https://${host}/${key}.txt`)).trim() !== key) throw new Error('the key is another one');
    } catch (error) { say(`Nothing told about ${host}, because its list of pages or its key could not be read: ${error.message}`); continue; }
    const { changed } = compare(told[host], pages);
    if (!changed.length) { say(`Nothing changed on ${host}.`); continue; }
    const answer = await announce({ host, paths: changed, key, post });
    say(answer);
    if (answer.startsWith('::warning::')) continue;
    now[host] = pages;
    news = true;
  }
  return { told: now, news };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) throw new Error('Name the file that keeps what was told.');
  const { indexNowKey: key, publishedElsewhere: hosts } = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
  // Without the file, every page is told once more, which does no harm.
  const before = await readFile(file, 'utf8').then(JSON.parse).catch(() => ({}));
  const { told, news } = await announceOthers({ hosts, key, told: before });
  if (news) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(told)}\n`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'news=true\n');
  }
}
