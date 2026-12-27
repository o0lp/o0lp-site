import { expect, test } from '@playwright/test';
import { contactLink, loadSites } from '../scripts/build.mjs';
import worker from '../sites/home/worker.js';

const sites = (await loadSites()).filter(({ redirect }) => !redirect);
const FORM = 'http://home.localhost:4173/contact';

/** Sends a message to the real worker, with stand-ins for Cloudflare's mail and counters. */
async function post(body, { limited = [], broken = false, address = 'owner@example.com', type = 'application/json', method = 'POST' } = {}) {
  const mail = [];
  const counted = [];
  const counter = (name) => ({ limit: async ({ key }) => { counted.push(`${name} ${key}`); return { success: !limited.includes(name) }; } });
  const env = {
    CONTACT_EMAIL: address, PER_VISITOR: counter('visitor'), EVERYONE: counter('everyone'),
    EMAIL: { send: async (message) => { if (broken) throw Object.assign(new Error('no'), { code: 'E_DELIVERY_FAILED' }); mail.push(message); } },
  };
  const response = await worker.fetch(new Request('https://o0lp.com/api/contact', {
    method, headers: { 'content-type': type, 'cf-connecting-ip': '192.0.2.1' }, body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  }), env);
  return { status: response.status, answer: await response.json(), mail, counted };
}
const good = { about: 'Softly', kind: 'bug', message: 'It stops.\nEvery time.', email: 'ada@example.com', homepage: '' };

test('a message is mailed with everything needed to answer it', async () => {
  const { status, mail, counted } = await post(good);
  expect(status).toBe(200);
  expect(mail).toEqual([{
    from: 'contact@o0lp.com', to: 'owner@example.com', replyTo: 'ada@example.com', subject: '[Softly] Bug: It stops. Every time.',
    text: 'It stops.\nEvery time.\n\n--\nAbout: Softly\nKind: Bug\nReply to: ada@example.com\nSent with the form at https://o0lp.com/contact',
  }]);
  expect(counted).toEqual(['visitor 192.0.2.1', 'everyone contact']);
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
    [429, good, { limited: ['visitor'] }], [429, good, { limited: ['everyone'] }], [502, good, { broken: true }],
  ];
  for (const [expected, body, options] of cases) {
    const { status, answer, mail } = await post(body, options);
    expect(status, JSON.stringify(body)?.slice(0, 80)).toBe(expected);
    expect(answer.error).toBeTruthy();
    expect(mail).toEqual([]);
  }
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

test('only public projects offer GitHub', async ({ page }) => {
  await page.goto(`${FORM}?about=softly&kind=bug`);
  await expect(page.getByTestId('contact-kind')).toHaveValue('bug');
  await expect(page.getByTestId('contact-github-link')).toHaveAttribute('href', 'https://github.com/o0lp/softly/issues/new/choose');
  for (const project of ['soon', 'game-starter-kit', '']) {
    await page.getByTestId('contact-about').selectOption(project);
    await expect(page.getByTestId('contact-github')).toBeHidden();
  }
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
