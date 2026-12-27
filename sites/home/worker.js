// Mails what people write on /contact. Nothing is stored here.
// CONTACT_EMAIL is where it goes. It is a secret, because this repository is public. See docs/deployment.md.
const KINDS = { bug: 'Bug', idea: 'Suggestion', question: 'Question', other: 'Message' };
const LARGEST = 30_000;

const reply = (status, body, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const refuse = (status, error, headers) => reply(status, { error }, headers);
const line = (value, length) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, length) : '';

async function contact(request, env) {
  if (request.method !== 'POST') return refuse(405, 'Use POST.', { allow: 'POST' });
  // Comes first, so that the tests of the live site notice a missing address.
  if (!env.CONTACT_EMAIL) return refuse(503, 'The form is not working at the moment.');
  // Other websites can't send this type from a visitor's browser without permission, which this never gives.
  if (!/^application\/json\b/.test(request.headers.get('content-type') ?? '')) return refuse(415, 'Send JSON.');
  const body = await request.text();
  if (body.length > LARGEST) return refuse(413, 'The message is too long.');
  let input;
  try { input = JSON.parse(body); } catch { return refuse(400, 'Send JSON.'); }

  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  const email = line(input?.email, 201);
  const kind = Object.hasOwn(KINDS, input?.kind ?? '') ? KINDS[input.kind] : KINDS.other;
  const about = line(input?.about, 60) || 'o0lp';
  if (!message) return refuse(422, 'Write a message first.');
  if (message.length > 5000) return refuse(422, 'The message can have 5,000 characters at most.');
  if (email && (email.length > 200 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email))) return refuse(422, 'The email address doesn’t look right.');
  // People can't see this field. A robot that filled it in is told that all went well.
  if (input.homepage) return reply(200, { sent: true });

  const visitor = await env.PER_VISITOR.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
  const everyone = visitor.success && await env.EVERYONE.limit({ key: 'contact' });
  if (!everyone.success) return refuse(429, 'There were too many messages just now. Try again in a minute.', { 'retry-after': '60' });

  try {
    await env.EMAIL.send({
      from: 'contact@o0lp.com',
      to: env.CONTACT_EMAIL,
      ...(email && { replyTo: email }),
      subject: `[${about}] ${kind}: ${line(message, 60)}`,
      text: `${message}\n\n--\nAbout: ${about}\nKind: ${kind}\nReply to: ${email || 'no address given'}\nSent with the form at https://o0lp.com/contact`,
    });
  } catch (error) {
    console.error('The contact form could not send a message:', error.code ?? error.name);
    return refuse(502, 'The message could not be sent. Try again later.');
  }
  return reply(200, { sent: true });
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') return contact(request, env);
    if (pathname.startsWith('/api/')) return refuse(404, 'There is nothing here.');
    return env.ASSETS.fetch(request);
  },
};
