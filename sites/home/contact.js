// The contact form. Links from other sites choose the project and the kind: /contact?about=softly&kind=bug.
// Its message goes to worker.js, which mails it.
const HINTS = {
  bug: 'What did you do, what did you expect, and what happened instead? Name the version, and your browser or operating system. Leave out passwords and other secrets.',
  buy: 'This is for buying a whole app or project, not a license to use one. Which one is it? Give your name, your company and its website, what you plan to do with it, and a price range. Leave your email address below. Send no files, passwords or payment details.',
  other: 'Leave out passwords and other secrets.',
};
const find = (id) => document.getElementById(id);
const form = find('contact-form');
const { about, kind, message, email, homepage } = form.elements;
const problem = form.querySelector('.problem');
const send = form.querySelector('[type=submit]');

function update() {
  find('message-hint').textContent = HINTS[kind.value] ?? HINTS.other;
  const code = about.selectedOptions[0].dataset.code;
  // Issues are public, so an offer doesn't belong there.
  find('on-github').hidden = !code || kind.value === 'buy';
  if (code) find('github-link').href = `${code}/issues/new/choose`;
}

const wanted = new URLSearchParams(location.search);
for (const [field, value] of [[about, wanted.get('about')], [kind, wanted.get('kind')]]) {
  if ([...field.options].some((option) => option.value === value)) field.value = value;
}
form.addEventListener('change', update);
update();
form.hidden = false;

/** Mailing takes a few seconds, so the button and a line below it say that it is going on. */
function working(busy) {
  send.disabled = busy;
  send.classList.toggle('busy', busy);
  send.textContent = busy ? 'Sending…' : 'Send message';
  find('sending').textContent = busy ? 'Sending your message. This can take a few seconds.' : '';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  problem.textContent = '';
  working(true);
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ about: about.selectedOptions[0].text, kind: kind.value, message: message.value, email: email.value, homepage: homepage.value }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error((await response.json()).error);
    find('sent-text').textContent = email.value ? `Thank you. If it needs an answer, it goes to ${email.value}.` : 'Thank you. You left no email address, so you won’t get an answer.';
    form.hidden = true;
    find('contact-sent').hidden = false;
    find('sent-title').focus({ preventScroll: true });
    // The form was taller than what replaces it, so the visitor could be looking at the bottom of the page.
    find('contact-sent').scrollIntoView({ block: 'center' });
  } catch (error) {
    // The server's own errors are written for visitors. Those of the browser, such as a lost connection, are not.
    const known = error.constructor === Error && error.message;
    problem.textContent = `${known || 'The message could not be sent.'} Your text is still here.`;
  } finally {
    working(false);
  }
});
