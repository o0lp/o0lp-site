import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { announceOthers } from '../scripts/announce-others.mjs';
import { announce, compare, dateChanges, fingerprint } from '../scripts/changes.mjs';

const page = (main, rest = '') => `<title>A</title><meta name="description" content="B">${rest}<main id="main">${main}</main>`;
const quiet = async (work) => { const log = console.log; const said = []; console.log = (text) => said.push(text); try { return [await work(), said.join('\n')]; } finally { console.log = log; } };

test('only what a page says counts as a change', () => {
  expect(fingerprint(page('Hello', '<script src="/new.js"></script>'))).toBe(fingerprint(page('Hello')));
  expect(fingerprint(page('<p data-testid="a">Hello</p>'))).toBe(fingerprint(page('<p>Hello</p>')));
  expect(fingerprint(page('Hello\r\nyou'))).toBe(fingerprint(page('Hello\nyou')));
  expect(fingerprint(page('Goodbye'))).not.toBe(fingerprint(page('Hello')));
  expect(fingerprint(page('Hello').replace('>A<', '>C<'))).not.toBe(fingerprint(page('Hello')));
});

test('a page keeps its date until it changes', () => {
  const before = { '/': { print: 'a', changed: 'old' }, '/undated': { print: 'b' }, '/edited': { print: 'c', changed: 'old' }, '/gone': { print: 'd' } };
  const now = { '/': { print: 'a' }, '/undated': { print: 'b' }, '/edited': { print: 'x' }, '/new': { print: 'y' } };
  expect(compare(before, now, 'today')).toEqual({
    pages: { '/': { print: 'a', changed: 'old' }, '/undated': { print: 'b' }, '/edited': { print: 'x', changed: 'today' }, '/new': { print: 'y', changed: 'today' } },
    changed: ['/edited', '/new', '/gone'],
  });
  // The first time, nobody knows when a page changed, so no date is made up.
  expect(compare(null, now, 'today')).toEqual({ pages: now, changed: Object.keys(now) });
});

test('the sitemap gets the dates, and an unreadable site stops nothing', async () => {
  const out = mkdtempSync(join(tmpdir(), 'changes-'));
  const built = () => writeFileSync(join(out, 'pages.json'), JSON.stringify({ '/': { print: 'new' } }));
  const online = (status, body) => async () => new Response(body, { status });
  try {
    built();
    expect(await dateChanges({ host: 'a.test', out, date: '2027-01-02T03:04:05.000Z', get: online(200, '{"/":{"print":"old"}}') })).toEqual(['/']);
    expect(readFileSync(join(out, 'sitemap.xml'), 'utf8')).toContain('<loc>https://a.test/</loc><lastmod>2027-01-02T03:04:05.000Z</lastmod>');
    built();
    expect(await dateChanges({ host: 'a.test', out, get: online(404, '') })).toEqual(['/']);
    expect(readFileSync(join(out, 'sitemap.xml'), 'utf8')).not.toContain('lastmod');
    built();
    const [changed, said] = await quiet(() => dateChanges({ host: 'a.test', out, get: online(500, '') }));
    expect(changed).toEqual([]);
    expect(said).toContain('::warning::');
    // What that leaves online makes the next deployment tell about every page, without a made-up date.
    const left = readFileSync(join(out, 'pages.json'), 'utf8');
    built();
    expect(await dateChanges({ host: 'a.test', out, get: online(200, left) })).toEqual(['/']);
    expect(readFileSync(join(out, 'sitemap.xml'), 'utf8')).not.toContain('lastmod');
  } finally { rmSync(out, { recursive: true }); }
});

test('IndexNow gets the changed addresses, and its refusal is only a warning', async () => {
  let sent;
  const said = await announce({ host: 'a.test', paths: ['/', '/b'], key: 'k', post: async (url, { body }) => { sent = [url, JSON.parse(body)]; return new Response('', { status: 202 }); } });
  expect(sent).toEqual(['https://api.indexnow.org/indexnow', { host: 'a.test', key: 'k', keyLocation: 'https://a.test/k.txt', urlList: ['https://a.test/', 'https://a.test/b'] }]);
  expect(said).toBe('Told IndexNow about 2 changed pages of a.test.');
  expect(await announce({ host: 'a.test', paths: ['/'], key: 'k', post: async () => new Response('', { status: 403 }) })).toContain('::warning::');
});

test('a site of another repository is told about once, and again only when something changed', async () => {
  const online = { 'https://a.test/pages.json': '{"/":{"print":"1"},"/b":{"print":"2"}}', 'https://a.test/k.txt': 'k\n', 'https://down.test/pages.json': 'null' };
  const sent = [], said = [];
  let status = 200;
  const run = (told) => announceOthers({
    hosts: ['down.test', 'a.test'], key: 'k', told, say: (text) => said.push(text),
    get: async (address) => new Response(online[address] ?? '', { status: address in online ? 200 : 404 }),
    post: async (_, { body }) => { sent.push(JSON.parse(body).urlList); return new Response('', { status }); },
  });
  const first = await run({});
  expect(sent.splice(0)).toEqual([['https://a.test/', 'https://a.test/b']]);
  expect(Object.keys(first.told)).toEqual(['a.test']);
  expect(said[0]).toContain('Nothing told about down.test');
  expect(await run(first.told)).toEqual({ told: first.told, news: false });
  expect(sent).toEqual([]);

  // A refused message is sent again the next time.
  online['https://a.test/pages.json'] = '{"/":{"print":"1"},"/b":{"print":"changed"}}';
  status = 429;
  expect(await run(first.told)).toEqual({ told: first.told, news: false });
  status = 200;
  expect((await run(first.told)).news).toBe(true);
  expect(sent).toEqual([['https://a.test/b'], ['https://a.test/b']]);

  // Without the key online, IndexNow would refuse, so it isn't even asked.
  delete online['https://a.test/k.txt'];
  expect((await run({})).news).toBe(false);
  expect(sent).toHaveLength(2);
});

test('every site shows the key of IndexNow', async ({ request }) => {
  const { indexNowKey } = JSON.parse(readFileSync('config.json', 'utf8'));
  for (const folder of ['home', 'bidcarver', 'softly']) {
    const answer = await request.get(`http://localhost:4173/${indexNowKey}.txt`, { headers: { host: `${folder}.localhost:4173` } });
    expect(await answer.text(), folder).toBe(indexNowKey);
  }
});
