import { expect, test } from '@playwright/test';
import { contactLink, loadSites } from '../scripts/build.mjs';
import worker, { Messages } from '../sites/home/worker.js';

const sites = (await loadSites()).filter(({ redirect }) => !redirect);
const FORM = 'http://home.localhost:4173/contact';

/** The real counter, with a stand-in for Cloudflare's storage. */
function counter() {
  const stored = new Map();
  const messages = new Messages({ storage: {
    get: async (key) => structuredClone(stored.get(key)), put: async (key, value) => { stored.set(key, structuredClone(value)); },
    deleteAll: async () => stored.clear(), setAlarm: async (at) => { stored.set('alarm', at); },
  } });
  return { stored, messages, idFromName: (name) => name, get: () => ({ fetch: (url, options) => messages.fetch(new Request(url, options)) }) };
}

/** Sends a message to the real worker, with stand-ins for Cloudflare's mail and counters. */
async function post(body, { limited = false, broken = false, messages = counter(), ip = '192.0.2.1', address = 'owner@example.com', type = 'application/json', method = 'POST' } = {}) {
  const mail = [];
  const env = {
    CONTACT_EMAIL: address, PER_VISITOR: { limit: async () => ({ success: !limited }) }, MESSAGES: messages,
    EMAIL: { send: async (message) => { if (broken) throw Object.assign(new Error('no'), { code: 'E_DELIVERY_FAILED' }); mail.push(message); } },
  };
  const response = await worker.fetch(new Request('https://o0lp.com/api/contact', {
    method, headers: { 'content-type': type, 'cf-connecting-ip': ip }, body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  }), env);
  return { status: response.status, answer: await response.json(), mail };
}
const good = { about: 'Softly', kind: 'bug', message: 'It stops.\nEvery time.', email: 'ada@example.com', homepage: '' };

test('a message is mailed with everything needed to answer it', async () => {
  const { status, mail } = await post(good);
  expect(status).toBe(200);
  expect(mail).toEqual([{
    from: 'contact@o0lp.com', to: 'owner@example.com', replyTo: 'ada@example.com', subject: '[Softly] Bug: It stops. Every time.',
    text: 'It stops.\nEvery time.\n\n--\nAbout: Softly\nKind: Bug\nReply to: ada@example.com\nSent with the form at https://o0lp.com/contact',
  }]);
});

test('an offer to buy an app says so in the subject', async () => {
  const { status, mail } = await post({ ...good, kind: 'buy', message: 'I would like to buy it.' });
  expect(status).toBe(200);
  expect(mail[0].subject).toBe('[Softly] Offer to buy: I would like to buy it.');
});

test.describe('A message that looks like an ad', () => {
  const pitch = 'Hello team,\n\nI was going through your website & I personally see a lot of potential in your website & business.\n\nWe help businesses rank not only on Google Search but also become discoverable on AI platforms like ChatGPT, Gemini, Claude, and Perplexity through SEO, AEO (Answer Engine Optimization), and GEO (Generative Engine Optimization).\n\nPlease provide your name, contact information, and email.\n\nWell wishes,\nJames\nWeb: https://seo.example/\n\nWeb platform expertise across Squarespace, Shopify, Wix, WordPress, GoDaddy etc.';
  const subject = async (message, more) => {
    const { status, mail } = await post({ ...good, kind: 'question', message, ...more });
    expect(status).toBe(200);
    expect(mail, 'it always arrives').toHaveLength(1);
    expect(mail[0].text).toContain(message);
    return mail[0].subject;
  };

  test('It arrives with its whole text, and the subject says so', async () => {
    expect(await subject(pitch)).toMatch(/^\[Possible ad\] \[Softly\] Question: Hello team,/);
    for (const message of [
      'Hi, I came across your site and noticed it is not on the first page of Google. Our team of experts can fix that at an affordable price.',
      'Hello, we offer high quality backlinks and guest posts on real blogs. Prices: www.links.example',
      'Hi there! I can help you get more traffic. We provide digital marketing for small companies. Can we schedule a quick call?',
      'We are a web design agency. We can redesign your website. Please share your phone number.',
    ]) expect(await subject(message), message).toContain('[Possible ad]');
  });

  const scare = 'Hello,\n\nOur review of your website shows that several important SEO (Search Engine Optimization) steps are incomplete. As a result, your website is not ranking on Google, Bing, and other search engines for keywords related to your business.\n\nPeople searching for your services are finding your competitors first. These lost customers never call, never email, and never visit your site. They simply go elsewhere.\n\nThis can be fixed. Reply with your contact number and a convenient time, and we\'ll call to explain what needs to be done.\n\nThanks,\nDaniel';

  test('It is also noticed when it only says what is wrong with the site', async () => {
    expect(await subject(scare)).toMatch(/^\[Possible ad\] \[Softly\] Question: Hello, Our review/);
    for (const message of [
      'Hi, there are some errors on your website that keep it from showing in search results. May I send you a screenshot?',
      'Your site doesn’t appear in Google search results, so you are losing customers. I’ll call you. What is the best time?',
      'I did an audit of your website. The SEO is poor and your competitors are ahead. Are you interested in a free report?',
      'Your website lacks online visibility. Share your phone number and WhatsApp for the full SEO report.',
    ]) expect(await subject(message), message).toContain('[Possible ad]');
  });

  test('Somebody who wants to buy is never marked, whatever the message says', async () => {
    for (const text of [pitch, scare]) expect(await subject(text, { kind: 'buy' })).toMatch(/^\[Softly\] Offer to buy: /);
    const company = 'I came across your website https://bidcarver.com. We help builders with SEO and digital marketing, and we offer software too.';
    for (const offer of [
      'We would like to buy Bidcarver.', 'Would you consider selling your app?', 'Are you open to an acquisition?', 'We want to acquire the product and its domain.', 'Is Fetchly for sale?',
      'We’d like to make an offer.', 'We want to purchase 20 licenses.', 'How much would it cost to buy it outright?', 'Our client may send you an offer for the calculator.',
    ]) for (const kind of ['question', 'other', 'idea']) for (const text of [company, scare]) expect(await subject(`${text} ${offer}`, { kind }), offer).not.toContain('[Possible ad]');
  });

  test('Ordinary messages are not marked', async () => {
    for (const message of [
      'I came across your website and like the SEO lesson. Could you add one about sitemaps? https://testersplayground.com/learn',
      'We help builders with estimates and use Bidcarver every day. Can it import our price list? Here is an example: https://example.com/prices.csv',
      'I found your site on Google. The link to the guide is broken: https://softly.o0lp.com/docs',
      'I can help you translate the app into Dutch. My number is in my profile: https://github.com/ada',
      'We offer courses in test automation. May we use your practice site in class? www.school.example',
      'Your pages rank well on Google, but the download fails with error 404.',
      'Your website is not ranking on Google for the name Softly. Maybe the sitemap is missing? See https://softly.o0lp.com/sitemap.xml',
      'Your site doesn’t load in Safari. I can send you a screenshot if you are interested.',
      'There is an error on your website: the search results stay empty. Reply to my email if you need the steps.',
      'How does Bidcarver compare with its competitors? Would you be interested in a short call about our estimates?',
      'Hoe werkt dit?',
    ]) expect(await subject(message), message).not.toContain('[Possible ad]');
  });
});

test('only a message is required', async () => {
  const { status, mail } = await post({ message: 'Hello' });
  expect(status).toBe(200);
  expect(mail[0].subject).toBe('[o0lp] Message: Hello');
  expect(mail[0]).not.toHaveProperty('replyTo');
});

test('nobody can add lines or recipients to the mail', async () => {
  const { mail } = await post({ ...good, about: 'Softly\r\nBcc: x@example.com' });
  expect(mail[0].subject).not.toMatch(/[\r\n]/);
  for (const email of ['a@example.com, b@example.com', 'A <a@example.com>', 'nobody', `${'a'.repeat(200)}@example.com`]) expect((await post({ ...good, email })).status, email).toBe(422);
});

test('what can’t be sent is refused with a reason, and mails nothing', async () => {
  const cases = [
    [422, { ...good, message: '  ' }], [422, { ...good, message: 'x'.repeat(5001) }], [422, { ...good, message: 5 }], [422, null], [400, '{'], [413, 'x'.repeat(30_001)],
    [405, good, { method: 'GET' }], [415, good, { type: 'text/plain' }], [503, good, { address: '' }],
    [429, good, { limited: true }], [502, good, { broken: true }],
  ];
  for (const [expected, body, options] of cases) {
    const { status, answer, mail } = await post(body, options);
    expect(status, JSON.stringify(body)?.slice(0, 80)).toBe(expected);
    expect(answer.error).toBeTruthy();
    expect(mail).toEqual([]);
  }
});

test.describe('one visitor can’t send messages over and over', () => {
  const HOUR = 3_600_000;
  const realNow = Date.now;
  let now;
  test.beforeEach(() => { now = 1_800_000_000_000; Date.now = () => now; });
  test.afterEach(() => { Date.now = realNow; });
  const send = async (messages, message, options) => {
    const { status, answer } = await post({ ...good, message }, { messages, ...options });
    return status === 200 ? 'sent' : `${status} ${answer.error}`;
  };

  test('three an hour, five a day, and then again the next day', async () => {
    const messages = counter();
    for (const text of ['1', '2', '3']) expect(await send(messages, text)).toBe('sent');
    expect(await send(messages, '4')).toBe('429 You have sent several messages already. Try again in an hour.');
    expect(await send(messages, '4', { ip: '192.0.2.2' }), 'somebody else').toBe('sent');
    now += HOUR + 1;
    for (const text of ['4', '5']) expect(await send(messages, text)).toBe('sent');
    now += HOUR + 1;
    expect(await send(messages, '6')).toBe('429 You have sent several messages today. Try again tomorrow.');
    now += 24 * HOUR;
    expect(await send(messages, '6')).toBe('sent');
  });

  test('the same text only once, also with other spaces and capitals', async () => {
    const messages = counter();
    expect(await send(messages, 'It stops.')).toBe('sent');
    expect(await send(messages, 'it   STOPS.')).toBe('429 You already sent this message.');
  });

  test('another address on the same IPv6 network is the same visitor', async () => {
    const messages = counter();
    for (const [index, ip] of ['2001:db8:0:1::1', '2001:db8::1:2:3:4:5', '2001:0DB8:0000:0001:a:b:c:d'].entries()) expect(await send(messages, `${index}`, { ip })).toBe('sent');
    expect(await send(messages, '4', { ip: '2001:db8:0:1:ffff::' })).toContain('Try again in an hour');
    expect(await send(messages, '4', { ip: '2001:db8:0:2::1' })).toBe('sent');
  });

  test('a hundred a day from everyone together', async () => {
    const messages = counter();
    for (let index = 0; index < 100; index++) expect(await send(messages, 'Hi', { ip: `198.51.100.${index}` })).toBe('sent');
    expect(await send(messages, 'Hi', { ip: '203.0.113.1' })).toContain('too many messages today');
  });

  test('a message that could not be mailed doesn’t count', async () => {
    const messages = counter();
    for (let index = 0; index < 4; index++) expect(await send(messages, 'Same', { broken: true })).toContain('502');
    expect(await send(messages, 'Same')).toBe('sent');
  });

  test('everything is forgotten after a day, also when nobody writes', async () => {
    const messages = counter();
    await send(messages, 'Hello');
    expect(JSON.stringify([...messages.stored])).not.toContain('Hello');
    now = messages.stored.get('alarm');
    await messages.messages.alarm();
    expect(messages.stored.size).toBe(0);
  });
});

test('a robot that fills in the hidden field mails nothing', async () => {
  const { status, mail } = await post({ ...good, homepage: 'https://spam.example' });
  expect(status).toBe(200);
  expect(mail).toEqual([]);
});

test('every site links to the form, with its own project chosen', async ({ page }) => {
  for (const site of sites) {
    for (const path of ['/', '/no-such-page']) {
      await page.goto(`http://${site.folder}.localhost:4173${path}`);
      await expect(page.getByTestId('contact-link')).toHaveAttribute('href', contactLink(site));
    }
    await page.goto(FORM + new URL(contactLink(site)).search);
    await expect(page.getByTestId('contact-about')).toHaveValue(site.folder === 'home' ? '' : site.folder);
  }
});

test('an app that has a new name still opens the form for itself', async ({ page }) => {
  await page.goto(`${FORM}?about=construction-estimator&kind=bug`);
  await expect(page.getByTestId('contact-about')).toHaveValue('bidcarver');
  await expect(page.getByTestId('contact-kind')).toHaveValue('bug');
});

test('the link in released copies of Fetchly App still chooses it', async ({ page }) => {
  await page.goto(`${FORM}?about=fetchly-app&kind=bug`);
  await expect(page.getByTestId('contact-about')).toHaveValue('fetchly-studio');
  await expect(page.getByTestId('contact-kind')).toHaveValue('bug');
});

test('a link with the old name of a project still chooses it', async ({ page }) => {
  await page.goto(`${FORM}?about=tdee-calculator&kind=bug`);
  await expect(page.getByTestId('contact-about')).toHaveValue('tdee-fit');
  await expect(page.getByTestId('contact-kind')).toHaveValue('bug');
});

test('only public projects offer GitHub', async ({ page }) => {
  await page.goto(`${FORM}?about=softly&kind=bug`);
  await expect(page.getByTestId('contact-kind')).toHaveValue('bug');
  await expect(page.getByTestId('contact-github-link')).toHaveAttribute('href', 'https://github.com/o0lp/softly/issues/new/choose');
  for (const project of ['soon', 'game-starter-kit', 'fetchly-studio', 'tdee-fit', 'bidcarver', '']) {
    await page.getByTestId('contact-about').selectOption(project);
    await expect(page.getByTestId('contact-github')).toBeHidden();
  }
});

test('an offer to buy asks who the buyer is, and stays off GitHub', async ({ page }) => {
  await page.goto(`${FORM}?about=softly&kind=buy`);
  await expect(page.getByTestId('contact-kind')).toHaveValue('buy');
  await expect(page.getByTestId('contact-hint')).toContainText('your company and its website');
  await expect(page.getByTestId('contact-github')).toBeHidden();
  await page.getByTestId('contact-kind').selectOption('question');
  await expect(page.getByTestId('contact-github')).toBeVisible();
});

test('a report of a problem asks for everything that a fix needs, and sends it with headings', async ({ page }) => {
  const known = 'SportsCardle, website\nTheme: contrast';
  await page.goto(`${FORM}?about=sportscardle&kind=bug#details=${encodeURIComponent(known)}`);
  const details = page.getByTestId('contact-details');
  await expect(details).toHaveValue(new RegExp(`^${known}\nBrowser: Mozilla.+\nScreen: \\d+ × \\d+$`));
  expect(new URL(page.url()).hash, 'the details stay out of the address').toBe('');
  await page.getByTestId('contact-example-open').click();
  await expect(page.getByTestId('contact-example')).toContainText('The Next button does nothing');

  let sent;
  await page.route('**/api/contact', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ json: { sent: true } }); });
  await page.getByTestId('contact-message').fill('My cards are gone.');
  await page.getByTestId('contact-steps').fill('1. Open the binder.\n2. Look.');
  await page.getByTestId('contact-often').selectOption('Every time');
  await details.fill('iPhone');
  await page.getByTestId('contact-send').click();
  await expect(page.getByTestId('contact-sent')).toBeVisible();
  expect(sent.message).toBe('Problem: My cards are gone.\n\nSteps:\n1. Open the binder.\n2. Look.\n\nHow often: Every time\n\nDevice: iPhone');
});

test('the longest report fits in one message, and other messages have one box', async ({ page }) => {
  await page.goto(`${FORM}?kind=bug`);
  let sent;
  await page.route('**/api/contact', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ json: { sent: true } }); });
  for (const name of ['message', 'steps', 'details']) {
    const field = page.getByTestId(`contact-${name}`);
    await field.fill('x'.repeat(await field.evaluate((element) => element.maxLength)));
  }
  await page.getByTestId('contact-send').click();
  await expect(page.getByTestId('contact-sent')).toBeVisible();
  expect(sent.message.length).toBeLessThanOrEqual(5000);

  await page.goto(`${FORM}?kind=question`);
  await expect(page.getByTestId('contact-report')).toBeHidden();
  await page.getByTestId('contact-message').fill('How?');
  await page.getByTestId('contact-send').click();
  await expect(page.getByTestId('contact-sent')).toBeVisible();
  expect(sent.message).toBe('How?');
});

test('a visitor sends a message, and a failure keeps the text', async ({ page }) => {
  await page.goto(`${FORM}?about=waitr`);
  await page.getByTestId('contact-message').fill('It waits too long.');
  await page.route('**/api/contact', (route) => route.abort());
  await page.getByTestId('contact-send').click();
  await expect(page.getByTestId('contact-problem')).toHaveText('The message could not be sent. Your text is still here.');
  await expect(page.getByTestId('contact-message')).toHaveValue('It waits too long.');
  await page.unroute('**/api/contact');
  await expect(page.getByTestId('contact-send')).toHaveText('Send message');

  let answer;
  const waiting = new Promise((resolve) => { answer = resolve; });
  await page.route('**/api/contact', async (route) => { await waiting; await route.continue(); });
  await page.getByTestId('contact-send').click();
  await expect(page.getByTestId('contact-send')).toHaveText('Sending…');
  await expect(page.getByTestId('contact-send')).toBeDisabled();
  await expect(page.getByTestId('contact-sending')).toContainText('can take a few seconds');
  answer();
  await expect(page.getByTestId('contact-sent')).toBeInViewport();
  await expect(page.getByTestId('contact-form')).toBeHidden();
});

test.describe('The timer that starts the checks of the live sites', () => {
  // Node has one fetch for the whole process, so each of these puts it back.
  async function tick(time, { status = 204, token = 'key', broken = false } = {}) {
    const [asked, mail, real, log] = [[], [], globalThis.fetch, console.error];
    globalThis.fetch = async (url, options) => { asked.push({ url, ...options }); if (broken) throw new TypeError('no network'); return new Response(null, { status }); };
    console.error = () => {};
    try {
      await worker.scheduled({ scheduledTime: Date.parse(time) }, { LIVE_CHECKS_TOKEN: token, CONTACT_EMAIL: 'owner@example.com', EMAIL: { send: async (message) => { mail.push(message); } } });
    } finally { globalThis.fetch = real; console.error = log; }
    return { asked, mail };
  }

  test('It asks GitHub to run them, and mails nothing', async () => {
    const { asked, mail } = await tick('2026-12-28T14:13:00Z');
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ url: 'https://api.github.com/repos/o0lp/o0lp-site/actions/workflows/live-sites.yml/dispatches', method: 'POST', body: '{"ref":"main"}' });
    expect(asked[0].headers.authorization).toBe('Bearer key');
    expect(mail).toEqual([]);
  });

  test('It says once a day when they do not start', async () => {
    for (const problem of [{ status: 401 }, { broken: true }]) {
      const { mail } = await tick('2026-12-28T14:13:00Z', problem);
      expect(mail).toHaveLength(1);
      expect(mail[0].subject).toContain('not being checked');
      expect(mail[0].text).not.toContain('Bearer');
      expect((await tick('2026-12-28T14:43:00Z', problem)).mail).toEqual([]);
      expect((await tick('2026-12-28T15:13:00Z', problem)).mail).toEqual([]);
    }
  });

  test('Without a key it asks nothing and mails nothing', async () => {
    expect(await tick('2026-12-28T14:13:00Z', { token: undefined })).toMatchObject({ mail: [] });
  });
});
