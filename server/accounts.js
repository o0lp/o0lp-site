// Optional accounts: one saved text for each person, with points, themes and badges, that follows them between the website and the app.
// Two projects have the same file, so change both together. Off unless the Worker has a database and the keys of Google or Apple.
import { endSession, forget, fromUs, json, no, signedOut, signIn, TABLES, visitor, ways, waysOf } from './sign-in.js';

const MOST = 60_000;
const OWN = [
  ...TABLES,
  'CREATE TABLE IF NOT EXISTS player(id TEXT PRIMARY KEY,made INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS save(player TEXT PRIMARY KEY,version INTEGER NOT NULL,text TEXT NOT NULL) WITHOUT ROWID',
];
/** The server makes its tables itself, because the build at Cloudflare can't change a database. Once for each start of the server. */
const ready = new WeakMap();
function tables(db) {
  if (!ready.has(db)) ready.set(db, db.batch(OWN.map((text) => db.prepare(text))).catch((error) => { ready.delete(db); throw error; }));
  return ready.get(db);
}

const PATHS = /^\/api\/(sign-in|signed-in|sign-out|me|save|app|apple-news)(\/|$)/;
/** The page inside the phone app has these addresses. */
const APPS = ['capacitor://localhost'];

/** Null: this isn't an address of an account. */
export async function accounts(request, env, url = new URL(request.url)) {
  if (!PATHS.test(url.pathname)) return null;
  const origin = request.headers.get('origin'), app = APPS.includes(origin);
  const share = (response) => { response.headers.set('vary', 'origin'); if (app) response.headers.set('access-control-allow-origin', origin); return response; };
  if (request.method === 'OPTIONS') return share(new Response(null, { status: app ? 204 : 403, headers: app ? { 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' } : {} }));
  return share(await answer(request, env, url, app).catch((error) => { console.error('The account failed:', error.message); return no(503, 'Accounts don’t answer right now. Nothing is lost on this device.'); }));
}

async function answer(request, env, url, app) {
  if (!ways(env).length) return no(404, 'Accounts are switched off');
  if (!(await env.PER_ACCOUNT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' })).success) return no(429, 'Too many requests. Try again in a minute.');
  const db = env.DB, at = `${request.method} ${url.pathname.slice(5)}`;
  await tables(db);
  // Apple's server and the first call of the app have neither our address nor a session. What they send proves who they are.
  if (!['POST apple-news', 'POST app/ticket', 'POST app/apple'].includes(at) && !fromUs(request, url)) return no(403, 'Only from the site itself');
  const signed = await signIn(request, env, url, {
    make: (player) => db.prepare('INSERT INTO player VALUES(?,?) ON CONFLICT DO NOTHING').bind(player, Date.now()).run(),
    home: (result, way) => `${env.ACCOUNT_PAGE ?? '/'}#${result}-${way}`,
  });
  if (signed) return signed;
  const me = await visitor(request, env);
  if (at === 'POST sign-out') { if (me) await endSession(env, me.key); return json({ ok: true }, 200, app ? {} : signedOut); }
  if (!me) return no(401, 'Sign in first');
  if (at === 'GET me') {
    const row = await db.prepare('SELECT p.made,s.version FROM player p LEFT JOIN save s ON s.player=p.id WHERE p.id=?').bind(me.player).first();
    if (!row) return no(401, 'Sign in first');
    // A device that had an account which was deleted elsewhere. What is on it isn't somebody else's then.
    const was = url.searchParams.get('was'), gone = was && !(await db.prepare('SELECT 1 n FROM player WHERE id=?').bind(was).first('n'));
    return json({ id: me.player, since: row.made, ways: await waysOf(env, me.player), version: row.version ?? 0, ...(gone && { gone: true }) }, 200, await me.renew());
  }
  if (at === 'DELETE me') {
    const rest = await forget(env, me.player);
    await db.batch([db.prepare('DELETE FROM save WHERE player=?').bind(me.player), ...rest, db.prepare('DELETE FROM player WHERE id=?').bind(me.player)]);
    return json({ ok: true }, 200, app ? {} : signedOut);
  }
  // Every device asks this again and again, so here is where a session goes on.
  if (at === 'GET save') return json(await db.prepare('SELECT version,text FROM save WHERE player=?').bind(me.player).first() ?? { version: 0, text: null }, 200, await me.renew());
  if (at === 'PUT save') {
    const version = Number(url.searchParams.get('version') ?? NaN), text = await request.text();
    if (!Number.isSafeInteger(version) || version < 0 || !text) return no(400, 'Send a version and the saved text');
    if (text.length > MOST) return no(413, 'Too long');
    // Only on top of the version that the device has seen, so that none can overwrite what another one saved.
    const done = version
      ? await db.prepare('UPDATE save SET text=?,version=version+1 WHERE player=? AND version=?').bind(text, me.player, version).run()
      : await db.prepare('INSERT INTO save SELECT ?1,1,?2 WHERE EXISTS(SELECT 1 FROM player WHERE id=?1) ON CONFLICT(player) DO NOTHING').bind(me.player, text).run();
    return done.meta.changes ? json({ version: version + 1 }) : no(409, 'Another device saved something newer');
  }
  return no(405, 'Not possible here');
}
