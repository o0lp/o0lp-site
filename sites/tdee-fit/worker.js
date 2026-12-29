// The optional account, under /api/. Off until site.json names a database and Cloudflare has the keys. See docs/accounts.md.
import { accounts } from './server/accounts.js';

export default {
  fetch: async (request, env) => await accounts(request, env) ?? Response.json({ error: 'Not found' }, { status: 404 }),
};
