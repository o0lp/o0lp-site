// Accounts on this computer: SQLite in memory instead of Cloudflare's database, and a page that stands in for Google and Apple. It never goes online.
import { generateKeyPairSync } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

/** The part of Cloudflare's database that accounts use. */
export function database(db = new DatabaseSync(':memory:')) {
  const statement = (text, values = []) => {
    const go = () => { const one = db.prepare(text); return one.columns().length ? { results: one.all(...values), meta: { changes: 0 } } : { results: [], meta: { changes: Number(one.run(...values).changes) } }; };
    return { go, bind: (...next) => statement(text, next), run: async () => go(), all: async () => go(), first: async (name) => { const row = go().results[0]; return row ? (name ? row[name] : row) : null; } };
  };
  return {
    db, prepare: (text) => statement(text),
    /** All or nothing, as at Cloudflare. */
    async batch(list) { db.exec('BEGIN'); try { const all = list.map((one) => one.go()); db.exec('COMMIT'); return all; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  };
}

const AT = '/stand-in';
const escape = (text) => String(text).replace(/[&<>"]/g, (one) => `&#${one.charCodeAt()};`);
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** `site` is where the site runs. Whoever signs in only types a name.
    `server` is where the server itself finds this page. Node doesn’t know names such as tdee-fit.localhost. */
export function standIn(site, own = {}, server = site) {
  const codes = new Map();
  const env = {
    DB: database(), PER_ACCOUNT: { limit: async () => ({ success: true }) }, ...own,
    GOOGLE_CLIENT_ID: 'us', GOOGLE_CLIENT_SECRET: 'made up', GOOGLE_AUTH: `${site}${AT}/google/auth/authorize`, GOOGLE_TOKEN: `${server}${AT}/google/auth/token`,
    APPLE: `${server}${AT}/apple`, APPLE_TEAM: 'TEAM', APPLE_KEY_ID: 'KEY', APPLE_SERVICE: 'us.web', APPLE_APP: 'us.app',
    APPLE_KEY: generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' }),
  };
  /** Null when the address isn't one of these. */
  async function answer(request) {
    const url = new URL(request.url), [, way, what] = url.pathname.match(/^\/stand-in\/(google|apple)\/auth\/(\w+)$/) ?? [];
    if (!way) return null;
    const asked = url.searchParams;
    if (what === 'authorize') {
      const who = asked.getAll('who').find(Boolean), to = new URL(asked.get('redirect_uri'));
      if (to.origin !== site) return new Response('Only for this computer', { status: 400 });
      if (!who) return new Response(`<!doctype html><title>Stand-in</title><h1>Not ${way === 'google' ? 'Google' : 'Apple'}: a stand-in for tests</h1><form>${[...asked].map(([name, value]) => `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`).join('')}<label>Who is signing in? <input name="who" required autofocus></label> <button>Continue</button> <button name="who" value="nobody" formnovalidate>Cancel</button></form>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      if (who === 'nobody') to.searchParams.set('error', way === 'google' ? 'access_denied' : 'user_cancelled_authorize');
      else {
        const code = crypto.randomUUID();
        codes.set(code, { sub: who, nonce: asked.get('nonce'), aud: asked.get('client_id') });
        to.searchParams.set('code', code);
      }
      to.searchParams.set('state', asked.get('state'));
      return new Response(null, { status: 302, headers: { location: to.href } });
    }
    if (what === 'token') {
      const code = new URLSearchParams(await request.text()).get('code'), who = codes.get(code);
      codes.delete(code);
      if (!who) return new Response('{}', { status: 400 });
      return Response.json({ refresh_token: way === 'apple' ? 'made-up' : undefined, id_token: `x.${part({ iss: way === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com', exp: Date.now() / 1000 + 3600, ...who })}.x` });
    }
    return new Response('{}');
  }
  return { env, answer };
}
