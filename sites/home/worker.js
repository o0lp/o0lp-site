// Mails what people write on /contact. The message itself is not stored.
// CONTACT_EMAIL is where it goes. It is a secret, because this repository is public. See docs/deployment.md.
const KINDS = { bug: 'Bug', idea: 'Suggestion', question: 'Question', buy: 'Offer to buy', other: 'Message' };
const LARGEST = 30_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// How many messages may be mailed. The last one protects the mailbox when many addresses take part.
const PER_HOUR = 3;
const PER_DAY = 5;
const EVERYONE_PER_DAY = 100;

// What mass mailings for services have in common. Each message still arrives: this only decides whether its subject says "Possible ad".
const SELLS = /\bSEO\b|search engine (?:optimi[sz]ation|ranking)|(?:answer|generative) engine optimi[sz]ation|\bback-?links?\b|\bguest post|\blink building\b|domain authority|(?:first|top|1st) page (?:of|on) google|\brank(?:ing|ed|s)? (?:\w+ ){0,4}(?:on|in|for) (?:google|bing|search|keywords)|\bsearch (?:engines|rankings?|results|visibility)\b|\bonline (?:presence|visibility)\b|(?:more|increase|boost|drive|generate) (?:\w+ ){0,3}(?:traffic|leads|sales)\b|digital marketing|social media marketing|web(?:site)? (?:re)?(?:design|development) (?:services?|company|agency|team)|(?:re)?design(?:ing)? your (?:web)?site/i;
const OFFERS = /\bwe (?:can )?(?:help|offer|provide|specialis?e|specialize|build|deliver)\b|\bI (?:can )?(?:offer|provide|help (?:businesses|companies|brands|website owners))\b|\b(?:we|I) (?:can|could|will|would (?:like|love) to) (?:\w+ ){0,2}(?:help|improve|boost|increase|redesign|rank|get) (?:\w+ )?you|\bour (?:agency|services|packages|experts|team of)\b|\bat (?:an? )?(?:affordable|low|reasonable) (?:price|cost|rate)/i;
const APPROACHES = /\b(?:going through|came across|visit(?:ed|ing)|looking at|found|review(?:ed|ing)|check(?:ed|ing) out|(?:review|audit|analysis) of) your (?:web)?site\b|https?:\/\/|\bwww\./i;
const ASKS = /\b(?:provide|share|send|give|reply with|respond with)(?: \w+)? your (?:\w+,? ){0,3}(?:name|phone|contact|number|email|whats ?app)|\b(?:schedule|book|hop on|quick|free|brief|short) (?:\w+ ){0,2}(?:call|chat|audit|consultation|quote|proposal|analysis)\b|\b(?:we|I)(?:[’']ll| will| can| could) (?:\w+ ){0,2}call\b|\bgive you a call\b|\b(?:convenient|good|best) time\b|\b(?:send|share|email)(?: \w+)? you (?:\w+ ){0,4}(?:quote|proposal|audit|report|packages|price list|prices|pricing|screenshots?)\b|\b(?:if you(?:[’']re| are)|would you be|are you) interested\b/i;
// Some never say what they offer. They tell the owner what is wrong with the site, and want to talk about it.
const SCARES = /\byour (?:web)?site\b[^.!?\n]{0,60}(?:\bnot\b|n[’']t\b|\bpoor|\black(?:s|ing)\b|\bmissing\b|\bfail|\berrors?\b|\bissues?\b|\bproblems?\b)|\b(?:errors?|issues?|problems?|mistakes)\b[^.!?\n]{0,40}\byour (?:web)?site\b|\bcompetitors?\b|\b(?:lost|los(?:e|ing)|missing out on) (?:\w+ ){0,3}(?:customers|clients|traffic|visitors|leads|sales|business)\b/i;
// Whoever may want to buy a project is never marked, also under another kind of message.
const BUYS = /\b(?:buy|buying|purchas(?:e|ing)|acquir(?:e|ing)|sell|selling)\b[^.!?\n]{0,60}\b(?:apps?|softwares?|projects?|products?|packages?|games?|sites?|websites?|domains?|business|company|licen[sc]es?|it|bidcarver|fetchly|softly|waitr|tdee|many skies|sportscardle|playground)\b|\bacquisition\b|\bfor sale\b|\b(?:make|made|submit|send) (?:you )?an offer\b|\boffer (?:to buy|for)\b/i;
const possibleAd = (kind, message) => kind !== KINDS.buy && !BUYS.test(message) && SELLS.test(message)
  && ((OFFERS.test(message) && (APPROACHES.test(message) || ASKS.test(message))) || (SCARES.test(message) && ASKS.test(message)));

const reply = (status, body, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const refuse = (status, error, headers) => reply(status, { error }, headers);
const line = (value, length) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, length) : '';

/** One visitor. A home or phone with IPv6 can pick any address that starts with the same four groups. */
function visitorOf(address) {
  if (!address.includes(':')) return address;
  const [start, end] = address.split('::');
  const groups = start.split(':').filter(Boolean);
  if (end !== undefined) groups.push(...Array(Math.max(0, 8 - groups.length - end.split(':').filter(Boolean).length)).fill('0'), ...end.split(':').filter(Boolean));
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '').toLowerCase()).join(':');
}

const fingerprint = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.toLowerCase().replace(/\s+/g, ' '))))].map((byte) => byte.toString(16).padStart(2, '0')).join('');

/** Remembers for a day who sent something, and a fingerprint of it. There is one of these for the whole site, so nobody gets around it by using another data center. */
export class Messages {
  constructor({ storage }) { this.storage = storage; }

  async recent() {
    return (await this.storage.get('sent') ?? []).filter(({ at }) => at > Date.now() - DAY);
  }

  async keep(sent) {
    if (!sent.length) return this.storage.deleteAll();
    await this.storage.put('sent', sent);
    await this.storage.setAlarm(sent[0].at + DAY + 1000);
  }

  async fetch(request) {
    const { visitor, text, id, undo } = await request.json();
    const sent = await this.recent();
    if (undo) {
      await this.keep(sent.filter((each) => each.id !== undo));
      return Response.json({});
    }
    const own = sent.filter((each) => each.visitor === visitor);
    const refused = own.some((each) => each.text === text) ? 'You already sent this message.'
      : own.length >= PER_DAY ? 'You have sent several messages today. Try again tomorrow.'
        : own.filter(({ at }) => at > Date.now() - HOUR).length >= PER_HOUR ? 'You have sent several messages already. Try again in an hour.'
          : sent.length >= EVERYONE_PER_DAY ? 'The form got too many messages today. Try again tomorrow.' : null;
    if (!refused) await this.keep([...sent, { visitor, text, id, at: Date.now() }]);
    return Response.json({ refused });
  }

  async alarm() { await this.keep(await this.recent()); }
}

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

  const visitor = visitorOf(request.headers.get('cf-connecting-ip') ?? 'unknown');
  // Stops a flood before it reaches the counter below.
  if (!(await env.PER_VISITOR.limit({ key: visitor })).success) return refuse(429, 'There were too many messages just now. Try again in a minute.', { 'retry-after': '60' });
  const id = crypto.randomUUID();
  const messages = env.MESSAGES.get(env.MESSAGES.idFromName('contact'));
  const ask = async (question) => (await messages.fetch('https://messages/', { method: 'POST', body: JSON.stringify(question) })).json();
  const { refused } = await ask({ visitor, id, text: await fingerprint(message) });
  if (refused) return refuse(429, refused);

  const ad = possibleAd(kind, message);
  try {
    await env.EMAIL.send({
      from: 'contact@o0lp.com',
      to: env.CONTACT_EMAIL,
      ...(email && { replyTo: email }),
      subject: `${ad ? '[Possible ad] ' : ''}[${about}] ${kind}: ${line(message, 60)}`,
      text: `${message}\n\n--\nAbout: ${about}\nKind: ${kind}\nReply to: ${email || 'no address given'}\nSent with the form at https://o0lp.com/contact`,
    });
  } catch (error) {
    // It didn't arrive, so it doesn't count.
    await ask({ undo: id });
    console.error('The contact form could not send a message:', error.code ?? error.name);
    return refuse(502, 'The message could not be sent. Try again later.');
  }
  return reply(200, { sent: true });
}

/**
 * Starts the checks of all live sites on GitHub, because GitHub's own schedule skips most of them. LIVE_CHECKS_TOKEN is a key that may do that.
 * When it can't, one email a day says so, because otherwise nobody would notice that nothing is checked.
 */
async function startLiveChecks(at, env) {
  let problem;
  if (!env.LIVE_CHECKS_TOKEN) problem = 'the key is missing';
  else {
    try {
      const response = await fetch('https://api.github.com/repos/o0lp/o0lp-site/actions/workflows/live-sites.yml/dispatches', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.LIVE_CHECKS_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'o0lp-site' },
        body: JSON.stringify({ ref: 'main' }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) problem = `GitHub answered ${response.status}`;
    } catch (error) { problem = `GitHub could not be reached (${error.name})`; }
  }
  if (!problem) return;
  console.error(`The checks of the live sites did not start: ${problem}`);
  if (!env.LIVE_CHECKS_TOKEN || !env.CONTACT_EMAIL || at.getUTCHours() !== 14 || at.getUTCMinutes() >= 30) return;
  await env.EMAIL.send({
    from: 'contact@o0lp.com',
    to: env.CONTACT_EMAIL,
    subject: '[o0lp] The live sites are not being checked',
    text: `The checks of the live sites did not start: ${problem}.\n\nThe key LIVE_CHECKS_TOKEN may have run out. https://github.com/o0lp/o0lp-site/blob/main/docs/deployment.md#checks-of-the-live-sites says how to replace it.`,
  });
}

export default {
  scheduled({ scheduledTime }, env) { return startLiveChecks(new Date(scheduledTime), env); },
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') return contact(request, env);
    if (pathname.startsWith('/api/')) return refuse(404, 'There is nothing here.');
    return env.ASSETS.fetch(request);
  },
};
