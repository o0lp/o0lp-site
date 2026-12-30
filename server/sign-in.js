// Signing in with Google or Apple, on the website and in the app. It knows nothing about what an account holds.
// Three projects have the same file, so change it in all of them together. It needs no package.
//
// What is kept of a person: a hash of the number that Google or Apple gives them. Never a name, a picture or an email address: none is asked for.
// `env`: DB is a D1 database. GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET switch Google on. APPLE_TEAM, APPLE_KEY_ID and APPLE_KEY switch Apple on, with
// APPLE_SERVICE for the website and APPLE_APP for the app. APP_SCHEME is the address that opens the app. GOOGLE_AUTH, GOOGLE_TOKEN and APPLE are for tests only.
const DAY = 864e5, STAY = 180 * DAY, TRIP_SECONDS = 600, TICKET = 2 * 60_000;
const SESSION = '__Host-session', TRIP = '__Host-sign-in';

/** The tables of this file. `login`: who may open an account. `apple`: what it takes to end a sign-in at Apple when the account is deleted. */
export const TABLES = [
  'CREATE TABLE IF NOT EXISTS login(id TEXT PRIMARY KEY,player TEXT NOT NULL) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS login_player ON login(player)',
  'CREATE TABLE IF NOT EXISTS session(id TEXT PRIMARY KEY,player TEXT NOT NULL,until INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS session_player ON session(player)',
  'CREATE INDEX IF NOT EXISTS session_until ON session(until)',
  'CREATE TABLE IF NOT EXISTS ticket(id TEXT PRIMARY KEY,login TEXT NOT NULL,challenge TEXT NOT NULL,until INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS apple(login TEXT PRIMARY KEY,token TEXT NOT NULL,client TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS way(login TEXT PRIMARY KEY,name TEXT NOT NULL) WITHOUT ROWID',
];

export const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export const no = (status, error) => json({ error }, status);
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const secret = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const hash = async (text) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const cookieOf = (request, name) => (request.headers.get('cookie') ?? '').split(/; */).find((one) => one.startsWith(`${name}=`))?.slice(name.length + 1);
const cookie = (name, value, seconds) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
const go = (to, ...cookies) => {
  const headers = new Headers({ location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  for (const one of cookies) headers.append('set-cookie', one);
  return new Response(null, { status: 302, headers });
};
const bearer = (request) => request.headers.get('authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1];

/** The ways to sign in that are set up. */
export const ways = (env) => env.DB ? [...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? ['google'] : []), ...(env.APPLE_TEAM && env.APPLE_KEY_ID && env.APPLE_KEY ? ['apple'] : [])] : [];

// Apple

const apple = (env, path) => `${env.APPLE ?? 'https://appleid.apple.com'}${path}`;
/** Apple has no fixed password for us: each request carries a short note signed with our key. */
async function appleSecret(env, client) {
  const part = (value) => b64(new TextEncoder().encode(JSON.stringify(value)));
  const now = Math.floor(Date.now() / 1000);
  const text = `${part({ alg: 'ES256', kid: env.APPLE_KEY_ID })}.${part({ iss: env.APPLE_TEAM, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: client })}`;
  const key = await crypto.subtle.importKey('pkcs8', unb64(env.APPLE_KEY.replace(/-----[^-]+-----|\\n|\s/g, '')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `${text}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)))}`;
}
const form = (body) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
const read = (token) => JSON.parse(new TextDecoder().decode(unb64(token.split('.')[1])));

/** Deletes what `trade` noted about a sign-in that made no account, because nobody could delete it later. */
const unfinished = (table) => `DELETE FROM ${table} WHERE login=?1 AND NOT EXISTS(SELECT 1 FROM login WHERE id=?1) AND NOT EXISTS(SELECT 1 FROM ticket WHERE login=?1)`;
/** The same for every ticket that ran out before the app used it. */
const expired = (table) => `DELETE FROM ${table} WHERE login IN(SELECT login FROM ticket WHERE until<?1) AND NOT EXISTS(SELECT 1 FROM login WHERE id=${table}.login) AND NOT EXISTS(SELECT 1 FROM ticket WHERE login=${table}.login AND until>=?1)`;

/** Trades the code that somebody came back with for who they are. The answer comes straight from Google or Apple over HTTPS, so its signature needs no check. Who it is for and when it ends do. */
async function trade(env, way, { code, client, back, proof, nonce }) {
  const google = way === 'google';
  const response = google
    ? await fetch(env.GOOGLE_TOKEN ?? 'https://oauth2.googleapis.com/token', form({ code, client_id: client, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: back, grant_type: 'authorization_code', code_verifier: proof }))
    : await fetch(apple(env, '/auth/token'), form({ code, client_id: client, client_secret: await appleSecret(env, client), grant_type: 'authorization_code', ...(back && { redirect_uri: back }) }));
  if (!response.ok) throw new Error(`${way} refused the sign-in: ${response.status}`);
  const answer = await response.json();
  const who = read(answer.id_token);
  const from = google ? ['https://accounts.google.com', 'accounts.google.com'] : ['https://appleid.apple.com'];
  // Apple only repeats the nonce when it supports it, and says so.
  const fresh = who.nonce === nonce || (!google && who.nonce === undefined && who.nonce_supported !== true);
  if (!from.includes(who.iss) || who.aud !== client || !(who.exp * 1000 > Date.now()) || !fresh || typeof who.sub !== 'string' || !who.sub) throw new Error(`${way} sent somebody that doesn’t fit`);
  const login = await hash(`${way}:${who.sub}`);
  const notes = [env.DB.prepare('INSERT INTO way VALUES(?,?) ON CONFLICT DO NOTHING').bind(login, way)];
  if (!google && answer.refresh_token) notes.push(env.DB.prepare('INSERT INTO apple VALUES(?,?,?) ON CONFLICT(login) DO UPDATE SET token=excluded.token,client=excluded.client').bind(login, answer.refresh_token, client));
  await env.DB.batch(notes);
  return login;
}

/** The account of a login, which is made the first time. With `player`, somebody who is signed in adds a second way. Null: that login already opens another account. */
async function open(env, login, player, make) {
  const db = env.DB, own = player ?? crypto.randomUUID();
  // Two sign-ins at once: only one of them makes the account.
  await db.prepare('INSERT INTO login VALUES(?,?) ON CONFLICT(id) DO NOTHING').bind(login, own).run();
  const id = await db.prepare('SELECT player FROM login WHERE id=?').bind(login).first('player');
  if (player) return id === player ? id : null;
  await make(id);
  return id;
}
async function startSession(env, player) {
  const token = secret(), now = Date.now();
  await env.DB.batch([env.DB.prepare('DELETE FROM session WHERE until<?').bind(now), env.DB.prepare('INSERT INTO session VALUES(?,?,?)').bind(await hash(token), player, now + STAY)]);
  return token;
}

/** Whoever sends this request: null without a session. `renew` has the headers that let it go on. */
export async function visitor(request, env) {
  const app = bearer(request), token = app ?? cookieOf(request, SESSION);
  if (!token) return null;
  const key = await hash(token), now = Date.now();
  const row = await env.DB.prepare('SELECT player,until FROM session WHERE id=? AND until>?').bind(key, now).first();
  return row && { player: row.player, key, async renew() {
    if (row.until - now > STAY / 2) return {};
    await env.DB.prepare('UPDATE session SET until=? WHERE id=?').bind(now + STAY, key).run();
    return app ? {} : { 'set-cookie': cookie(SESSION, token, STAY / 1000) };
  } };
}
/** Another site can't make somebody's browser change anything. The app shows its key instead of a cookie, which no other site has. */
export const fromUs = (request, url) => request.method === 'GET' || !!bearer(request) || request.headers.get('origin') === url.origin;
export const signedOut = { 'set-cookie': cookie(SESSION, '', 0) };
export const endSession = (env, key) => env.DB.prepare('DELETE FROM session WHERE id=?').bind(key).run();
export const waysOf = async (env, player) => (await env.DB.prepare('SELECT w.name FROM login l LEFT JOIN way w ON w.login=l.id WHERE l.player=?').bind(player).all()).results.map(({ name }) => name ?? 'google').sort();

/** Ends the sign-in at Apple, which its rules ask for (5.1.1(v)), and gives what deletes every trace of this file. A silent Apple must not keep an account alive. */
export async function forget(env, player) {
  const { results } = await env.DB.prepare('SELECT a.token,a.client FROM apple a JOIN login l ON l.id=a.login WHERE l.player=?').bind(player).all();
  for (const { token, client } of results) {
    try {
      const response = await fetch(apple(env, '/auth/revoke'), form({ client_id: client, client_secret: await appleSecret(env, client), token, token_type_hint: 'refresh_token' }));
      if (!response.ok) console.error('Apple did not end the sign-in:', response.status);
    } catch (error) { console.error('Apple did not end the sign-in:', error.message); }
  }
  return ['DELETE FROM apple WHERE login IN(SELECT id FROM login WHERE player=?1)', 'DELETE FROM way WHERE login IN(SELECT id FROM login WHERE player=?1)', 'DELETE FROM ticket WHERE login IN(SELECT id FROM login WHERE player=?1)', 'DELETE FROM session WHERE player=?1', 'DELETE FROM login WHERE player=?1'].map((text) => env.DB.prepare(text).bind(player));
}

/** Tells whether a note really comes from Apple. */
async function fromApple(env, token) {
  const [head, body, sign] = token.split('.');
  const { kid, alg } = JSON.parse(new TextDecoder().decode(unb64(head)));
  const { keys } = await (await fetch(apple(env, '/auth/keys'))).json();
  const jwk = keys.find((one) => one.kid === kid);
  if (alg !== 'RS256' || !jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64(sign), new TextEncoder().encode(`${head}.${body}`))) return null;
  const note = read(token);
  return note.iss === 'https://appleid.apple.com' && [env.APPLE_SERVICE, env.APPLE_APP].includes(note.aud) ? note : null;
}

/**
 * Answers the addresses for signing in, or null when this isn't one of them. The rest of the account is up to the caller.
 * `make(player)`: makes the account when it is new. `home(result, way)`: where the website goes on, where result is "signed-in", "added", "taken", "canceled" or "failed".
 */
export async function signIn(request, env, url, { make, home }) {
  const at = `${request.method} ${url.pathname.replace(/^\/api\//, '')}`;
  const start = at.match(/^GET sign-in(?:\/(google|apple))?$/);
  if (start) {
    const way = start[1] ?? 'google', challenge = url.searchParams.get('app') ?? '';
    if (!ways(env).includes(way) || (way === 'apple' && !env.APPLE_SERVICE)) return no(404, 'This way to sign in is switched off');
    if (challenge && !/^[\w-]{43}$/.test(challenge)) return no(400, 'Not a sign-in of the app');
    const [state, nonce, proof] = [secret(), secret(), secret()];
    const to = new URL(way === 'google' ? env.GOOGLE_AUTH ?? 'https://accounts.google.com/o/oauth2/v2/auth' : apple(env, '/auth/authorize'));
    const google = way === 'google';
    // Google wants "profile" or "email" beside "openid". Nothing of it is read or kept. Apple is asked for neither a name nor an address.
    const ask = { client_id: google ? env.GOOGLE_CLIENT_ID : env.APPLE_SERVICE, redirect_uri: `${url.origin}/api/signed-in${google ? '' : '/apple'}`, response_type: 'code', state, nonce, ...(google ? { scope: 'openid profile', code_challenge: await hash(proof), code_challenge_method: 'S256', prompt: 'select_account' } : { response_mode: 'query' }) };
    for (const [name, value] of Object.entries(ask)) to.searchParams.set(name, value);
    return go(to.href, cookie(TRIP, [state, nonce, proof, url.searchParams.has('add') ? 'add' : '', challenge].join('.'), TRIP_SECONDS));
  }
  const back = at.match(/^GET signed-in(\/apple)?$/);
  if (back) {
    const way = back[1] ? 'apple' : 'google', [state, nonce, proof, add, challenge] = (cookieOf(request, TRIP) ?? '').split('.');
    const end = (result, ...cookies) => go(challenge ? `${env.APP_SCHEME}://signed-in?result=${result}` : home(result, way), cookie(TRIP, '', 0), ...cookies);
    const error = url.searchParams.get('error');
    if (error === 'access_denied' || error === 'user_cancelled_authorize') return end('canceled');
    const code = url.searchParams.get('code');
    if (!proof || url.searchParams.get('state') !== state || !code || !ways(env).includes(way)) return end('failed');
    try {
      // Before anything is noted, so that a sign-in that can't be added leaves nothing.
      const own = add && !challenge ? await visitor(request, env) : null;
      if (add && !challenge && !own) return end('failed');
      const login = await trade(env, way, { code, client: way === 'google' ? env.GOOGLE_CLIENT_ID : env.APPLE_SERVICE, back: `${url.origin}${url.pathname}`, proof, nonce });
      if (challenge) {
        // The app gets a ticket for two minutes, which is worth nothing without the proof that only the app has.
        const ticket = secret(), now = Date.now();
        await env.DB.batch([env.DB.prepare('INSERT INTO ticket VALUES(?,?,?,?)').bind(await hash(ticket), login, challenge, now + TICKET), ...[expired('apple'), expired('way'), 'DELETE FROM ticket WHERE until<?1'].map((text) => env.DB.prepare(text).bind(now))]);
        return go(`${env.APP_SCHEME}://signed-in?ticket=${ticket}`, cookie(TRIP, '', 0));
      }
      const player = await open(env, login, own?.player, make);
      if (!player) return end('taken');
      return own ? end('added') : end('signed-in', cookie(SESSION, await startSession(env, player), STAY / 1000));
    } catch (error) { console.error('The sign-in failed:', error.message); return end('failed'); }
  }
  if (at === 'POST app/ticket' || at === 'POST app/apple') {
    const text = await request.text(), body = text.length < 5000 ? await Promise.resolve(text).then(JSON.parse).catch(() => null) : null;
    const own = bearer(request) ? await visitor(request, env) : null;
    if (bearer(request) && !own) return no(401, 'Sign in first');
    let login;
    if (at.endsWith('ticket')) {
      if (typeof body?.ticket !== 'string' || typeof body.proof !== 'string') return no(400, 'Send the ticket and its proof');
      // Taken away before it is looked at, so that it can't be used twice.
      const row = await env.DB.prepare('DELETE FROM ticket WHERE id=? RETURNING login,challenge,until').bind(await hash(body.ticket)).first();
      if (!row || row.until < Date.now() || row.challenge !== await hash(body.proof)) {
        if (row) await env.DB.batch(['apple', 'way'].map((table) => env.DB.prepare(unfinished(table)).bind(row.login)));
        return no(401, 'This sign-in is over. Try again.');
      }
      login = row.login;
    } else {
      if (!ways(env).includes('apple') || !env.APPLE_APP) return no(404, 'This way to sign in is switched off');
      if (typeof body?.code !== 'string' || typeof body.nonce !== 'string') return no(400, 'Send the code and the nonce');
      try { login = await trade(env, 'apple', { code: body.code, client: env.APPLE_APP, nonce: body.nonce }); } catch (error) { console.error('The sign-in failed:', error.message); return no(401, 'Apple didn’t confirm this sign-in. Try again.'); }
    }
    const player = await open(env, login, own?.player, make);
    if (!player) return no(409, 'That sign-in already has an account of its own.');
    return json(own ? { added: true } : { token: await startSession(env, player) });
  }
  // Apple tells when somebody stops using their Apple Account here, or deletes it.
  if (at === 'POST apple-news') {
    if (!ways(env).includes('apple')) return no(404, 'Switched off');
    try {
      const text = await request.text(), note = text.length < 20_000 && await fromApple(env, JSON.parse(text).payload);
      if (!note) return no(400, 'Not from Apple');
      const event = typeof note.events === 'string' ? JSON.parse(note.events) : note.events;
      if (['consent-revoked', 'account-delete', 'account-deleted'].includes(event?.type)) {
        const login = await hash(`apple:${event.sub}`), player = await env.DB.prepare('SELECT player FROM login WHERE id=?').bind(login).first('player');
        // The devices are signed out. What was saved stays, so that signing in again brings it back; only the person deletes it.
        if (player) await env.DB.batch([env.DB.prepare('DELETE FROM session WHERE player=?').bind(player), env.DB.prepare('DELETE FROM apple WHERE login=?').bind(login)]);
      }
      return json({ ok: true });
    } catch { return no(400, 'Not from Apple'); }
  }
  return null;
}
