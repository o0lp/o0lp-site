// Signing in at TDEE Fit, against the real code of the server and a page that stands in for Google and Apple (scripts/local-accounts.mjs).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { standIn } from '../scripts/local-accounts.mjs';
import { accounts } from '../server/accounts.js';
import { hash } from '../server/sign-in.js';

const address = 'http://tdee-fit.localhost:4173';
const IN = 'You’re signed in. Your badges now follow you.';
let people = 0;
const somebody = () => `person ${Date.now()}-${process.pid}-${people += 1}`;
const told = (page) => page.getByTestId('account-told');
const badges = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tdee-badges')));

/** A browser of its own, as on another computer. */
async function device(browser, saved) {
  const context = await browser.newContext();
  await context.clock.install({ time: '2026-12-29T12:00:00-05:00' });
  await context.route(/^https:/, (route) => route.abort());
  if (saved) await context.addInitScript((text) => { if (!localStorage.getItem('tdee-badges')) localStorage.setItem('tdee-badges', text); }, JSON.stringify(saved));
  const page = await context.newPage();
  await page.goto(`${address}/account`);
  return page;
}
async function signIn(page, way, who) {
  await page.getByTestId(`sign-in-${way}`).click();
  await page.getByLabel('Who is signing in?').fill(who);
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** Signs out and says yes to the question. */
async function signOut(page) {
  await page.getByTestId('sign-out').click();
  await page.getByTestId('sign-out-sure-yes').click();
}

test('nobody is asked to sign in, and nothing is sent about somebody who did not', async ({ browser }) => {
  const page = await device(browser), asked = [];
  page.on('request', (request) => { if (/\/api\//.test(request.url())) asked.push(request.url()); });
  await page.reload();
  await expect(page.getByTestId('account')).toContainText('You never need an account to use this site.');
  await expect(page.getByTestId('sign-out')).toBeHidden();
  // Apple's rule: its button is not smaller than the other.
  const [apple, google] = await Promise.all(['apple', 'google'].map((way) => page.getByTestId(`sign-in-${way}`).boundingBox()));
  expect(apple.width).toBeGreaterThanOrEqual(google.width);
  expect(apple.height).toBeGreaterThanOrEqual(Math.max(44, google.height));
  await page.clock.fastForward('11:00');
  const scripts = [];
  page.on('request', (request) => { if (request.url().endsWith('/account.js')) scripts.push(request.url()); });
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  expect([asked, scripts]).toEqual([[], []]);
});

// Found on 2026-12-29: a press before the script was there did nothing, and nothing said so.
test('the buttons to sign in wait for their script', async ({ browser }) => {
  const page = await device(browser);
  let go;
  const held = new Promise((resolve) => { go = resolve; });
  await page.route('**/account.js', async (route) => { await held; await route.continue(); });
  await page.reload();
  for (const way of ['apple', 'google']) await expect(page.getByTestId(`sign-in-${way}`)).toBeDisabled();
  go();
  await signIn(page, 'apple', somebody());
  await expect(told(page)).toHaveText(IN);
});

test('badges of two browsers come together, and the card that was changed last wins', async ({ browser }) => {
  const who = somebody();
  const first = await device(browser, { earned: { 'web-first': '2026-12-20', 'web-pi': '2026-12-21' }, shown: ['web-pi'], had: ['did:calculate'] });
  const second = await device(browser, { earned: { 'web-first': '2026-12-10', 'web-copy': '2026-12-22' }, shown: [] });
  for (const page of [first, second]) { await signIn(page, 'google', who); await expect(told(page)).toHaveText(IN); }
  expect(second.url(), 'nothing of the sign-in stays in the address').toBe(`${address}/account`);
  const saved = await badges(second);
  expect(saved.earned).toMatchObject({ 'web-first': '2026-12-10', 'web-pi': '2026-12-21', 'web-copy': '2026-12-22' });
  expect(saved.shown).toEqual(['web-pi']);
  await second.goto(`${address}/badges`);
  await expect(second.getByTestId('badge-web-pi')).toContainText('Earned');
  // A change goes out about a minute later, and the other browser learns of it when somebody comes back.
  await second.getByTestId('badge-show-web-copy').click();
  const sent = second.waitForRequest((request) => request.method() === 'PUT');
  await second.clock.fastForward('01:05');
  // What was typed, read or tried isn't in it.
  expect(Object.keys(JSON.parse((await sent).postData())).sort()).toEqual(['earned', 'shown', 'v']);
  await first.clock.fastForward('11:00');
  await first.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await first.clock.fastForward('00:05');
  await expect.poll(async () => (await badges(first)).shown).toEqual(['web-pi', 'web-copy']);
  expect((await badges(first)).had).toContain('did:calculate');
});

/** Node doesn't know the name tdee-fit.localhost, so it asks this computer for that site. */
const here = { host: 'tdee-fit.localhost:4173' };
const local = (url) => new URL(url, address).href.replace('//tdee-fit.localhost', '//localhost');
/** What the app for iPhone does, without its window. */
async function app(request, who) {
  const proof = `proof-${who}`, hash = createHash('sha256').update(proof).digest('base64url');
  const go = (url, cookie = '') => request.get(local(url), { maxRedirects: 0, headers: { ...here, cookie } });
  const start = await go(`/api/sign-in/google?app=${hash}`), cookie = start.headers()['set-cookie'].split(';')[0];
  const back = await go(`${start.headers().location}&who=${encodeURIComponent(who)}`);
  const end = new URL((await go(back.headers().location, cookie)).headers().location);
  expect(end.protocol).toBe('tdeefit:');
  const { token } = await (await request.post(local('/api/app/ticket'), { headers: here, data: { ticket: end.searchParams.get('ticket'), proof } })).json();
  expect(token).toMatch(/^[\w-]{43}$/);
  return { ...here, authorization: `Bearer ${token}` };
}

test('the app and the website share an account, and each keeps what only the other knows', async ({ browser, playwright }) => {
  const who = somebody(), request = await playwright.request.newContext(), headers = await app(request, who);
  const ours = { v: 1, other: 420, unlocked: ['blueberry'], earned: { 'day-pi': '2026-03-14', 'themes-1': '2026-12-01' }, shown: [], later: { more: true } };
  expect((await request.put(local('/api/save?version=0'), { headers, data: ours })).status()).toBe(200);
  const page = await device(browser, { earned: { 'web-first': '2026-12-20' }, shown: [] });
  await signIn(page, 'google', who);
  await expect(told(page)).toHaveText(IN);
  await expect(page.getByTestId('account-ways')).toContainText('You also have 2 badges from the app');
  expect((await badges(page)).earned['day-pi'], 'badges of the app stay there').toBeUndefined();
  const { version, text } = await (await request.get(local('/api/save'), { headers })).json();
  expect(version).toBe(2);
  expect(JSON.parse(text)).toMatchObject({ ...ours, earned: { ...ours.earned, 'web-first': '2026-12-20' } });
  await request.dispose();
});

test('nobody sees the results of somebody else, and none of them goes into the account', async ({ browser }) => {
  const [one, two] = [somebody(), somebody()], page = await device(browser), sent = [];
  page.on('request', (request) => { if (request.method() !== 'GET') sent.push(request.postData() ?? ''); });
  const saved = JSON.stringify({ v: 1, days: [{ day: '2026-12-28', age: 41, height: 175, weight: 83.7, sex: 'female', units: 'metric', activity: 'light' }] });
  const numbers = () => page.evaluate(() => localStorage.getItem('tdee-numbers'));
  await page.evaluate((text) => localStorage.setItem('tdee-numbers', text), saved);
  for (const [who, has] of [[one, saved], [two, null], [one, saved]]) {
    await signIn(page, 'google', who);
    await expect(told(page)).toHaveText(IN);
    expect(await numbers()).toBe(has);
    await signOut(page);
    await expect(told(page)).toContainText('You’re signed out.');
  }
  expect(sent.filter((text) => /83\.7|height|weight/.test(text))).toEqual([]);
});

test('two people in one browser do not mix', async ({ browser }) => {
  const [one, two] = [somebody(), somebody()], page = await device(browser, { earned: { 'web-pi': '2026-12-21' }, shown: [], quiet: true });
  await signIn(page, 'google', one);
  await expect(told(page)).toHaveText(IN);
  await signOut(page);
  await expect(told(page)).toHaveText('You’re signed out. Your badges are still here.');
  expect((await badges(page)).earned).toHaveProperty('web-pi');
  expect((await page.context().cookies()).filter(({ name }) => name === '__Host-session')).toEqual([]);
  await signIn(page, 'apple', two);
  await expect(told(page)).toHaveText(IN);
  expect((await badges(page)).earned ?? {}).not.toHaveProperty('web-pi');
  expect((await badges(page)).quiet, 'a choice for this browser').toBe(true);
  await signOut(page);
  await expect(told(page)).toContainText('You’re signed out.');
  await signIn(page, 'google', one);
  await expect(told(page)).toHaveText(IN);
  expect((await badges(page)).earned).toHaveProperty('web-pi');
});

// The owner had both and took them for two sign-ins, and one press ended "both" without a word (2026-12-30).
test('the second way in is explained, and signing out asks first', async ({ browser }) => {
  const who = somebody(), page = await device(browser), sure = page.getByTestId('sign-out-sure');
  await signIn(page, 'apple', who);
  await expect(told(page)).toHaveText(IN);
  await expect(page.getByTestId('account-also')).toHaveText('Also use Google (optional)');
  await expect(page.getByTestId('account-why')).toContainText('This doesn’t make a second account. Google then opens this same one');
  await page.getByTestId('sign-out').click();
  await expect(sure).toContainText('Your badges stay in this browser and in your account.');
  await expect(sure).toContainText('To come back, use Apple again.');
  await page.getByTestId('sign-out-sure-no').click();
  await expect(sure).toBeHidden();
  await expect(page.getByTestId('nav-account')).toHaveText('Signed in', { useInnerText: true });
  await signIn(page, 'google', who);
  await expect(told(page)).toHaveText('You can now also sign in with Google.');
  await page.getByTestId('sign-out').click();
  await expect(sure).toContainText('Google and Apple both stay connected to your account');
  expect((await new AxeBuilder({ page }).include('[data-testid="sign-out-sure"]').analyze()).violations).toEqual([]);
  await page.getByTestId('sign-out-sure-yes').click();
  await expect(told(page)).toContainText('You’re signed out.');
  await signIn(page, 'google', who);
  await expect(page.getByTestId('account-ways')).toContainText('Google or Apple');
});

test('a second way in opens the same account, unless it has one already', async ({ browser }) => {
  const [one, two] = [somebody(), somebody()], page = await device(browser), other = await device(browser);
  await signIn(other, 'apple', two);
  await expect(told(other)).toHaveText(IN);
  await signIn(page, 'google', one);
  await expect(told(page)).toHaveText(IN);
  await expect(page.getByTestId('sign-in-google')).toBeHidden();
  await signIn(page, 'apple', two);
  await expect(told(page)).toContainText('already has an account of its own');
  await signIn(page, 'apple', one);
  await expect(told(page)).toHaveText('You can now also sign in with Apple.');
  await expect(page.getByTestId('account-ways')).toContainText('Both open this one account');
  await expect(page.getByTestId('account-second')).toBeHidden();
});

test('deleting asks first, takes everything away, and signs out the other browsers', async ({ browser }) => {
  const who = somebody(), page = await device(browser, { earned: { 'web-pi': '2026-12-21' }, shown: [] }), other = await device(browser);
  for (const one of [page, other]) { await signIn(one, 'google', who); await expect(told(one)).toHaveText(IN); }
  await page.getByTestId('delete-account').click();
  await page.getByTestId('account-sure-no').click();
  await expect(page.getByTestId('sign-out')).toBeVisible();
  await page.getByTestId('delete-account').click();
  await page.getByTestId('account-sure-yes').click();
  await expect(told(page)).toContainText('are deleted');
  expect((await badges(page)).earned).toHaveProperty('web-pi');
  await other.clock.fastForward('11:00');
  await other.reload();
  await other.clock.fastForward('00:05');
  await expect(told(other)).toContainText('You were signed out.');
  // Signed out on any page, not only on this one.
  await signIn(other, 'google', who);
  await expect(told(other)).toHaveText(IN);
  expect(await other.evaluate(async () => (await (await fetch('/api/save')).json()).version)).toBe(1);
});

test('badges stay when the account was deleted in another browser, and go into the next one', async ({ browser }) => {
  const who = somebody(), page = await device(browser, { earned: { 'web-pi': '2026-12-21' }, shown: [] }), other = await device(browser);
  for (const one of [page, other]) { await signIn(one, 'google', who); await expect(told(one)).toHaveText(IN); }
  await other.getByTestId('delete-account').click();
  await other.getByTestId('account-sure-yes').click();
  await expect(told(other)).toContainText('are deleted');
  await page.clock.fastForward('11:00');
  await page.reload();
  await page.clock.fastForward('00:05');
  await expect(told(page)).toContainText('You were signed out.');
  await signIn(page, 'google', who);
  await expect(told(page)).toHaveText(IN);
  expect((await badges(page)).earned).toHaveProperty('web-pi');
  expect(await page.evaluate(async () => (await (await fetch('/api/save')).json()).text)).toContain('web-pi');
});

test('a canceled, failed or silent sign-in changes nothing', async ({ browser }) => {
  const page = await device(browser, { earned: { 'web-pi': '2026-12-21' }, shown: [] });
  await page.getByTestId('sign-in-apple').click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByTestId('sign-in-apple')).toBeVisible();
  await expect(told(page)).toHaveText('');
  await page.goto(`${address}/api/signed-in?code=made-up&state=wrong`);
  await expect(told(page)).toHaveText('Google didn’t finish the sign-in. Try again in a minute.');
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.route('**/api/**', (route) => route.fulfill({ status: 503, json: {} }));
  await signOut(page);
  await expect(told(page)).toContainText('That didn’t work.');
  await expect(page.getByTestId('sign-out'), 'the cookie is still there, so this is the truth').toBeVisible();
  await page.unroute('**/api/**');
  // Something from a newer version is never written over.
  let written = 0;
  await page.route('**/api/save*', (route) => { if (route.request().method() === 'PUT') written += 1; return route.fulfill({ json: { version: 5, text: '{"v":2}' } }); });
  await page.clock.fastForward('11:00');
  await page.reload();
  await page.clock.fastForward('00:05');
  await page.waitForTimeout(300);
  expect(written).toBe(0);
  expect((await badges(page)).earned).toHaveProperty('web-pi');
});

// The owner looked for it on 2026-12-30 and found it only far down on the page with the badges.
test('signing in is in sight at the top of the start page, on a phone too', async ({ browser }) => {
  const page = await device(browser);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(address);
  const link = page.getByTestId('nav-account');
  await expect(link).toHaveText(/^Sign in/);
  await expect(link.locator('.signed-in')).toBeHidden();
  const { y, height } = await link.boundingBox();
  expect(y + height).toBeLessThan(100);
  await page.setViewportSize({ width: 390, height: 664 });
  await link.click();
  await expect(page).toHaveURL(`${address}/account`);
  await expect(page.getByTestId('sign-in-google')).toBeInViewport({ ratio: 1 });
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await expect(link.locator('.signed-in')).toBeVisible();
  await expect(link).toHaveText('Signed in', { useInnerText: true });
  await page.goto(`${address}/badges`);
  await expect(link.locator('.signed-out')).toBeHidden();
  await expect(page.getByTestId('badges-sign-in')).toBeHidden();
  await page.getByTestId('badges-to-account').click();
  await signOut(page);
  await expect(link.locator('.signed-out')).toBeVisible();
});

// In every app of the owner: the top right says who is signed in, and an end isn't silent (2026-12-30).
test('the way to the account is at the top right on every screen', async ({ browser }) => {
  const page = await device(browser), link = page.getByTestId('nav-account');
  for (const signedIn of [false, true]) {
    await page.evaluate((on) => document.documentElement.toggleAttribute('data-signed-in', on), signedIn);
    for (const width of [320, 390, 430, 760, 1000, 1280, 1920]) {
      await page.setViewportSize({ width, height: 700 });
      const [mine, header, name] = await Promise.all([link, page.getByTestId('site-header'), page.getByTestId('home-link')].map((one) => one.boundingBox()));
      const edge = await page.getByTestId('site-header').evaluate((one) => parseFloat(getComputedStyle(one).paddingRight));
      expect(Math.abs(header.x + header.width - edge - mine.x - mine.width), `${width} pixels`).toBeLessThan(2);
      expect(Math.abs(mine.y + mine.height / 2 - name.y - name.height / 2), `${width} pixels, beside the name`).toBeLessThan(4);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test('a sign-in that ended by itself says so on every page until somebody answers', async ({ browser }) => {
  const page = await device(browser), line = page.getByTestId('signed-out');
  const end = async () => { await page.context().clearCookies(); await page.clock.fastForward('11:00'); await page.goto(address); await page.clock.fastForward('00:05'); };
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await end();
  await expect(line).toContainText('You were signed out. Your badges are still here.');
  await expect(page.getByTestId('nav-account')).toHaveText('Sign in', { useInnerText: true });
  await page.goto(`${address}/tdee-chart`);
  await expect(line).toBeVisible();
  expect((await new AxeBuilder({ page }).include('[data-testid="signed-out"]').analyze()).violations).toEqual([]);
  await page.getByTestId('signed-out-in').click();
  await expect(told(page)).toContainText('You were signed out.');
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.goto(address);
  await expect(page.getByTestId('nav-account')).toHaveText('Signed in', { useInnerText: true });
  await expect(line).toHaveCount(0);
  await end();
  await page.getByTestId('signed-out-close').click();
  await expect(page.getByTestId('nav-account')).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(line).toHaveCount(0);
});

test('signing out yourself brings no line about it, and a strange answer signs nobody out', async ({ browser }) => {
  const page = await device(browser);
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.route('**/api/{me,save}*', (route) => route.fulfill({ status: 403, json: {} }));
  await page.goto(`${address}/account#added-google`);
  await page.reload();
  await expect(told(page)).toContainText('That didn’t work.');
  await expect(page.getByTestId('sign-out')).toBeVisible();
  await page.unroute('**/api/{me,save}*');
  await signOut(page);
  await expect(told(page)).toContainText('You’re signed out.');
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('signed-out')).toHaveCount(0);
});

test('badges earned on another page follow too', async ({ browser }) => {
  const page = await device(browser);
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.goto(`${address}/about`);
  await page.getByTestId('calculate-link').scrollIntoViewIfNeeded();
  await expect.poll(async () => (await badges(page)).had).toContain('read:about');
  const sent = page.waitForRequest((request) => request.method() === 'PUT');
  await page.clock.fastForward('01:05');
  expect(Object.keys(JSON.parse((await sent).postData()).earned)).toContain('web-read-1');
});

test('a clock that was ahead once does not stop the saving', async ({ browser }) => {
  const page = await device(browser, { earned: { 'web-pi': '2026-12-21' }, shown: [] });
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.evaluate(() => {
    const mine = JSON.parse(localStorage.getItem('tdee-account'));
    localStorage.setItem('tdee-account', JSON.stringify({ ...mine, at: Date.now() + 10 * 864e5, mark: 'something older' }));
  });
  const asked = page.waitForRequest((request) => request.url().endsWith('/api/save'), { timeout: 5000 });
  await page.reload();
  await expect(page.getByTestId('sign-out')).toBeVisible();
  await page.clock.fastForward('01:05');
  await asked;
});

// A device asks for what is saved all the time, and only once who it is. Without this, everybody had to sign in again after half a year.
test('a session goes on for whoever keeps coming back', async () => {
  const { env } = standIn('https://tdeefit.com'), token = 'a'.repeat(43);
  const ask = (path) => accounts(new Request(`https://tdeefit.com/api/${path}`, { headers: { authorization: `Bearer ${token}` } }), env);
  expect((await ask('save')).status).toBe(401);
  await env.DB.prepare('INSERT INTO player VALUES(?,?)').bind('me', 1).run();
  await env.DB.prepare('INSERT INTO session VALUES(?,?,?)').bind(await hash(token), 'me', Date.now() + 5 * 864e5).run();
  expect((await ask('save')).status).toBe(200);
  expect(await env.DB.prepare('SELECT until FROM session').first('until')).toBeGreaterThan(Date.now() + 170 * 864e5);
});

test('deleting an account empties every table of it', async () => {
  const { env } = standIn('https://tdeefit.com', { APPLE: undefined, APPLE_KEY: undefined }), db = env.DB.db, token = 'b'.repeat(43);
  const ask = (path, method = 'GET', body) => accounts(new Request(`https://tdeefit.com/api/${path}`, { method, body, headers: { authorization: `Bearer ${token}` } }), env);
  await ask('save');
  for (const [table, ...row] of [['player', 'me', 1], ['login', 'my login', 'me'], ['way', 'my login', 'google'], ['ticket', 't', 'my login', 'proof', 1], ['session', await hash(token), 'me', Date.now() + 5 * 864e5],
    ['player', 'other', 1], ['login', 'other login', 'other']]) db.prepare(`INSERT INTO ${table} VALUES(${row.map(() => '?')})`).run(...row);
  db.prepare("INSERT INTO apple VALUES('my login','key','app')").run();
  expect((await ask('save?version=0', 'PUT', 'mine')).status).toBe(200);
  // The database says which tables there are, so that a new one can't be forgotten.
  const all = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(({ name }) => name);
  const has = (table) => /"(me|my login)"/.test(JSON.stringify(db.prepare(`SELECT * FROM ${table}`).all()));
  const { tables } = JSON.parse(readFileSync('privacy/privacy.json', 'utf8'));
  for (const table of all) if (tables[table].gone.startsWith('with the account')) expect(has(table), `${table} has a row of the person, so that the test can see it go`).toBe(true);
  // Apple doesn't answer here. The account goes all the same.
  const old = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('No Apple here'); };
  try { expect((await ask('me', 'DELETE')).status).toBe(200); } finally { globalThis.fetch = old; }
  expect(all.filter(has)).toEqual([]);
  expect(db.prepare('SELECT count(*) n FROM login').get().n).toBe(1);
});

// Nobody could delete what such a sign-in leaves, because it has no account. The policy says that it goes.
test('a sign-in to the app that nobody finishes leaves nothing', async () => {
  const { env } = standIn('https://tdeefit.com'), db = env.DB.db, day = 864e5;
  const post = (body) => accounts(new Request('https://tdeefit.com/api/app/ticket', { method: 'POST', body: JSON.stringify(body) }), env);
  await accounts(new Request('https://tdeefit.com/api/me'), env);
  const left = () => ['way', 'apple', 'ticket'].flatMap((table) => db.prepare(`SELECT * FROM ${table}`).all().map((row) => `${table} ${row.login}`)).sort();
  const add = async (login, until) => {
    db.prepare('INSERT INTO way VALUES(?,?)').run(login, 'apple');
    db.prepare("INSERT INTO apple VALUES(?,'key','app')").run(login);
    db.prepare('INSERT INTO ticket VALUES(?,?,?,?)').run(await hash(login), login, 'proof', until);
  };
  await add('late', 1);
  expect((await post({ ticket: 'late', proof: 'x' })).status).toBe(401);
  expect(left()).toEqual([]);
  // Somebody who has an account keeps what belongs to it.
  await add('mine', Date.now() + day);
  db.prepare("INSERT INTO login VALUES('mine','me')").run();
  expect((await post({ ticket: 'mine', proof: 'wrong' })).status).toBe(401);
  expect(left()).toEqual(['apple mine', 'way mine']);
});

for (const theme of ['pear', 'ocean', 'midnight']) test(`the account is readable in ${theme}`, async ({ browser }) => {
  const page = await device(browser);
  await page.evaluate((id) => { document.documentElement.dataset.theme = id; }, theme);
  await page.setViewportSize({ width: 360, height: 740 });
  const look = async () => expect((await new AxeBuilder({ page }).include('[data-testid="account"]').analyze()).violations).toEqual([]);
  await look();
  await signIn(page, 'google', somebody());
  await expect(told(page)).toHaveText(IN);
  await page.evaluate((id) => { document.documentElement.dataset.theme = id; }, theme);
  await look();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
