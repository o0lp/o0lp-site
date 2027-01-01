import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { BADGES } from '../sites/tdee-fit/badge-list.js';
import { THEMES } from '../sites/tdee-fit/themes.js';

const address = 'http://tdee-fit.localhost:4173';

const badges = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tdee-badges')));

/** Calculates, which leads to the dashboard. */
async function calculate(page, weight = '75') {
  await page.goto(address);
  await page.getByTestId('age').fill('30');
  await page.getByTestId('weight').fill(weight);
  await page.getByTestId('height-cm').fill('175');
  await page.getByTestId('sex-female').check();
  await page.getByTestId('activity').selectOption('moderate');
  await page.getByTestId('eligibility').check();
  await page.getByTestId('calculate').click();
  await expect(page).toHaveURL(`${address}/dashboard`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
}
/** Calculates and comes back to the calculator, which still has everything. */
async function fillIn(page) {
  await calculate(page);
  await page.goto(address);
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
}
const numbers = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tdee-numbers')));

for (const mode of ['JavaScript disabled', 'the calculator script unavailable']) {
  test(`a native submission with ${mode} sends none of the calculator details`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: mode !== 'JavaScript disabled' });
    try {
      const page = await context.newPage();
      if (mode === 'the calculator script unavailable') await page.route('**/app.js', (route) => route.abort());
      await page.goto(address);
      for (const [id, value] of [['age', '30'], ['weight', '75'], ['height-cm', '175']]) await page.getByTestId(id).fill(value);
      await page.getByTestId('sex-female').check();
      await page.getByTestId('activity').selectOption('moderate');
      await page.getByTestId('eligibility').check();
      const named = await page.getByTestId('calculator-form').locator('input[name], select[name], textarea[name]').count();
      let submitted;
      await page.route('**/*', async (route) => {
        submitted = route.request().url();
        await route.fulfill({ status: 200, body: '' });
      });
      await page.getByTestId('calculate').click();
      expect(new URL(submitted).search).toBe('');
      expect(named).toBe(0);
    } finally {
      await context.close();
    }
  });
}

// Found by the owner on 2026-12-30: calculating led nowhere, and the result was gone after another page.
test('calculating leads to the dashboard, and the result is still there after another page', async ({ page }) => {
  await calculate(page);
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await expect(page.getByTestId('dash-when')).toContainText('You use about 2,376 calories a day.');
  await expect(page.getByTestId('tile-weight')).toHaveText('75 kg');
  await expect(page.getByTestId('tile-badges')).toHaveText(new RegExp(`^[2-9] of ${BADGES.length}$`)); // one for the calculation, the others for the day and the month
  await expect(page.getByTestId('dash-none')).toBeHidden();
  await page.goto(`${address}/nutrition`);
  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await page.getByTestId('dash-again').click();
  for (const [id, value] of [['age', '30'], ['weight', '75'], ['height-cm', '175'], ['activity', 'moderate']]) await expect(page.getByTestId(id)).toHaveValue(value);
  await expect(page.getByTestId('sex-female')).toBeChecked();
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await page.getByTestId('open-dashboard').click();
  await expect(page).toHaveURL(`${address}/dashboard`);
});

test('US units come back as they were typed', async ({ page }) => {
  await page.goto(address);
  await page.getByTestId('units-imperial').check();
  for (const [id, value] of [['age', '40'], ['weight', '165.5'], ['height-ft', '5'], ['height-in', '11']]) await page.getByTestId(id).fill(value);
  await page.getByTestId('sex-male').check();
  await page.getByTestId('eligibility').check();
  await page.getByTestId('calculate').click();
  await expect(page.getByTestId('tile-weight')).toHaveText('165.5 lb');
  await page.getByTestId('dash-again').click();
  await expect(page.getByTestId('units-imperial')).toBeChecked();
  for (const [id, value] of [['age', '40'], ['weight', '165.5'], ['height-ft', '5'], ['height-in', '11']]) await expect(page.getByTestId(id)).toHaveValue(value);
});

test('each day keeps its last result, and graphs come on the second day', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 1, 12));
  await calculate(page, '80');
  await calculate(page, '78');
  await expect(page.getByTestId('tile-days')).toHaveText('1');
  await expect(page.getByTestId('graphs').locator('figure')).toHaveCount(0);
  await page.clock.setFixedTime(new Date(2026, 11, 1, 12));
  await calculate(page, '76.5');
  await expect(page.getByTestId('tile-days')).toHaveText('2');
  await expect(page.getByTestId('tile-weight-note')).toHaveText('−1.5 kg since Nov 1, 2026');
  await expect(page.getByTestId('history-table').getByRole('row')).toHaveCount(3);
  await expect(page.getByTestId('history-table').getByRole('row').nth(1)).toContainText('76.5 kg');
  await expect(page.getByTestId('graph-weight-told')).toHaveText('Dec 1, 2026: 76.5 kg');
  await page.getByTestId('graph-weight').locator('svg').hover({ position: { x: 60, y: 60 } });
  await expect(page.getByTestId('graph-weight-told')).toHaveText('Nov 1, 2026: 78 kg');
  expect((await badges(page)).had).toEqual(expect.arrayContaining(['did:dashboard', 'did:graphs']));
});

test('results are deleted only after a question, and clearing the form keeps them', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('clear').click();
  await expect(page.getByTestId('clear-status')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('age')).toHaveValue('');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await page.getByTestId('delete-results').click();
  await page.getByTestId('delete-no').click();
  expect((await numbers(page)).days).toHaveLength(1);
  await page.getByTestId('delete-results').click();
  await page.getByTestId('delete-yes').click();
  await expect(page.getByTestId('delete-status')).toHaveText('Your results are deleted.');
  await expect(page.getByTestId('dash-none')).toBeVisible();
  expect(await numbers(page)).toBeNull();
  await page.getByTestId('dash-calculate').click();
  await expect(page.getByTestId('age')).toHaveValue('');
});

test('saved results that cannot be read are never written over, and a browser that keeps nothing still calculates', async ({ page }) => {
  await page.goto(address);
  for (const text of ['{"v":1,', '{"v":2,"days":[]}', 'null']) {
    await page.evaluate((saved) => localStorage.setItem('tdee-numbers', saved), text);
    await page.reload();
    for (const [id, value] of [['age', '30'], ['weight', '75'], ['height-cm', '175']]) await page.getByTestId(id).fill(value);
    await page.getByTestId('sex-female').check();
    await page.getByTestId('activity').selectOption('moderate');
    await page.getByTestId('eligibility').check();
    await page.getByTestId('calculate').click();
    await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
    await expect(page).toHaveURL(`${address}/`);
    expect(await page.evaluate(() => localStorage.getItem('tdee-numbers'))).toBe(text);
  }
  await page.goto(`${address}/dashboard`);
  await expect(page.getByTestId('dash-broken')).toBeVisible();
  await page.getByTestId('delete-results').click();
  await page.getByTestId('delete-yes').click();
  await expect(page.getByTestId('dash-none')).toBeVisible();
  // One entry that makes no sense doesn't take the others with it.
  await page.evaluate(() => localStorage.setItem('tdee-numbers', JSON.stringify({ v: 1, days: [null, { day: '2026-12-01', weight: 'x' }, { day: '2026-12-02', age: 30, height: 175, weight: 75, sex: 'female', units: 'metric', activity: 'moderate' }] })));
  await page.reload();
  await expect(page.getByTestId('tile-days')).toHaveText('1');
});

test('the dashboard lists every feature, and each leads somewhere', async ({ page }) => {
  await page.goto(`${address}/dashboard`);
  const count = (kind) => page.getByTestId(`features-${kind}`).getByRole('listitem').count();
  const [here, app, pro, plus] = await Promise.all(['here', 'app', 'pro', 'plus'].map(count));
  await expect(page.getByTestId('features')).toContainText(`${here} are unlocked on this site right now, for free. ${app} more are free in the app`);
  await expect(page.getByTestId('features')).toContainText(`and ${pro + plus} belong to its two extras`);
  await expect(page.getByTestId('features-here').getByText('Unlocked', { exact: true })).toHaveCount(here);
  await expect(page.getByTestId('features-pro').getByText('Locked. Pro', { exact: true })).toHaveCount(pro);
  await page.getByTestId('feature-app-meal-plan-link').click();
  await expect(page).toHaveURL(`${address}/app-help#meal-plan`);
  await expect(page.locator('#meal-plan')).toBeInViewport();
});

test('the dashboard shows the app, and says that it is coming', async ({ page }) => {
  await calculate(page);
  await page.getByTestId('dash-app').click();
  await expect(page.getByTestId('app-soon')).toBeInViewport();
  await expect(page.getByTestId('app-soon')).toContainText('Coming soon to the App Store');
  await expect(page.locator('a[href*="apps.apple.com"]')).toHaveCount(0);
  const pictures = page.getByTestId('previews').getByRole('img');
  await expect(pictures).toHaveCount(8);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((image) => image.naturalWidth)).toBe(480);
  }
  await page.getByTestId('preview-plan').click();
  await expect(page).toHaveURL(`${address}/app-help#meal-plan`);
});

test('the dashboard reads well with every kind of theme and on a phone', async ({ page }) => {
  await page.goto(address);
  await page.evaluate(() => localStorage.setItem('tdee-numbers', JSON.stringify({ v: 1, days: ['2026-11-01', '2026-12-01'].map((day, index) => ({ day, age: 30, height: 175, weight: 120 - index, sex: 'female', units: 'metric', activity: 'sedentary' })) })));
  for (const theme of ['greens', 'midnight', 'blueprint', 'gingham']) {
    await page.setViewportSize(theme === 'midnight' ? { width: 1280, height: 800 } : { width: 320, height: 740 });
    await page.evaluate((id) => localStorage.setItem('tdee-theme', id), theme);
    await page.goto(`${address}/dashboard`);
    await expect(page.getByTestId('graph-calories')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), theme).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0].html]), theme).toEqual([]);
  }
});

test('shows a marked example until the form is complete', async ({ page }) => {
  await page.goto(address);
  await page.getByTestId('calculate').click();
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,633');
});

test('calculates, and follows later changes', async ({ page }) => {
  await fillIn(page);
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,376');
  await expect(page.getByTestId('resting-value')).toHaveText('1,533 kcal');
  await page.getByTestId('age').fill('');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
  await page.getByTestId('age').fill('40');
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  await expect(page.getByTestId('maintenance-value')).toHaveText('2,298');
});

test('converts measurements when the units change', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('units-imperial').check();
  await expect(page.getByTestId('height-ft')).toHaveValue('5');
  await expect(page.getByTestId('height-in')).toHaveValue('8.9');
  await expect(page.getByTestId('weight')).toHaveValue('165.3');
});

test('never shows 12 inches', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('units-imperial').check();
  await page.getByTestId('height-ft').fill('5');
  await page.getByTestId('height-in').fill('11.96');
  await expect(page.getByTestId('result-person')).toContainText('6 ft 0 in');
  await page.getByTestId('height-in').fill('11.94');
  await expect(page.getByTestId('result-person')).toContainText('5 ft 11.9 in');
});

test('explains measurements that give no usable estimate', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('height-cm').fill('1');
  await page.getByTestId('weight').fill('1');
  await expect(page.getByTestId('form-error')).toContainText('do not produce a usable estimate');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
});

test('clearing removes the measurements', async ({ page }) => {
  await fillIn(page);
  await page.getByTestId('clear').click();
  await expect(page.getByTestId('age')).toHaveValue('');
  await expect(page.getByTestId('result-tag')).toHaveText('Example');
});

test('never sends measurements, and keeps them only in this browser', async ({ page }) => {
  const requests = [];
  await page.goto(address);
  page.on('request', (request) => requests.push(request.url()));
  await page.getByTestId('age').fill('30');
  await page.getByTestId('weight').fill('75');
  await page.getByTestId('height-cm').fill('175');
  await page.getByTestId('sex-male').check();
  await page.getByTestId('eligibility').check();
  await page.getByTestId('calculate').click();
  await expect(page).toHaveURL(`${address}/dashboard`);
  await expect(page.getByTestId('result-tag')).toHaveText('Your estimate');
  // The dashboard and its files load. Nothing goes along with that, and no address has data in it.
  expect(requests.filter((url) => url.startsWith(address) && /[?&]|\/api\//.test(url))).toEqual([]);
  expect(requests.filter((url) => /\b(75|175)\b/.test(url))).toEqual([]);
  expect(await page.evaluate(() => [location.search, Object.keys(localStorage).sort(), sessionStorage.length])).toEqual(['', ['tdee-badges', 'tdee-numbers'], 0]);
  // The badges say that something was calculated, and nothing about it.
  const { had, earned } = await badges(page);
  expect(had.filter((one) => !/^month:\d{4}-\d\d$|^date:\d\d-\d\d$|^week:[\d-]{10}$|^year:\d{4}$|^season:\d\d$|^weekday:\d$|^time:\d+$|^part:index\/|^part:\//.test(one))).toEqual(['did:calculate', expect.stringMatching(/^calcmonth:\d{4}-\d\d$/), 'did:dashboard']);
  expect(Object.keys(earned)).toContain('web-first');
});

test('the chart agrees with the calculator', async ({ page }) => {
  await page.goto(`${address}/tdee-chart`);
  await expect(page.getByTestId('chart-male').getByRole('row')).toHaveCount(16);
  // 10 × 75 + 6.25 × 178 − 5 × 35 + 5 = 1,692.5, times 1.2.
  await expect(page.getByTestId('chart-male').getByRole('row', { name: '75 kg' })).toContainText('2,031');
});

test('shows a range around the result, which can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(address);
  await expect(page.getByTestId('margin-value')).toHaveText('2,370–2,896 kcal');
  await expect(page.getByTestId('result-actions')).toBeHidden();
  await fillIn(page);
  await expect(page.getByTestId('result-person')).toHaveText('Age 30, 175 cm, 75 kg, female');
  await expect(page.getByTestId('margin-value')).toHaveText('2,138–2,613 kcal');
  await page.getByTestId('copy-result').click();
  await expect(page.getByTestId('copy-status')).toHaveText('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('TDEE estimate: 2,376 kcal a day');
  expect(copied).toContain('Age 30, 175 cm, 75 kg, female');
});

test('says so when the browser refuses to copy', async ({ page }) => {
  await fillIn(page);
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('refused')); });
  await page.getByTestId('copy-result').click();
  await expect(page.getByTestId('copy-status')).toContainText('didn’t allow copying');
});

test('a citation leads to the source with the same number', async ({ page }) => {
  for (const path of ['how-tdee-is-calculated', 'activity-multipliers', 'find-your-maintenance-calories', 'nutrition']) {
    await page.goto(`${address}/${path}`);
    const cites = await page.locator('.cite a').evaluateAll((links) => links.map((link) => ({ number: Number(link.textContent), id: link.hash.slice(1) })));
    expect(cites.length).toBeGreaterThan(3);
    await page.goto(`${address}/references`);
    const numbers = await page.locator('.refs').evaluateAll((lists) => Object.fromEntries(lists.flatMap((list) => [...list.children].map((item, index) => [item.id, list.start + index]))));
    for (const { number, id } of cites) expect(numbers[id], id).toBe(number);
  }
});

test('the example of finding maintenance calories adds up', async ({ page }) => {
  await page.goto(`${address}/find-your-maintenance-calories`);
  const rows = await page.getByTestId('example-table').locator('tbody tr').evaluateAll((all) => all.map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent.replaceAll(',', '').replace('−', '-'))));
  const intake = Number((await page.locator('#main').innerText()).match(/eats ([\d,]+) kcal/)[1].replace(',', ''));
  for (const [column, perUnit] of [[0, 3500], [1, 7700]]) {
    const [first, last, change, days, fromBody, answer] = rows.map((row) => row[column]);
    expect(Number(last) - Number(first)).toBeCloseTo(Number(change), 5);
    const daily = -Number(change) * perUnit / Number(days);
    expect(fromBody).toContain(`÷ ${days} = ${Math.round(daily)}`);
    expect(Math.round((intake + daily) / 10) * 10).toBe(parseInt(answer));
  }
});

test('prints the result without the form', async ({ page }) => {
  await fillIn(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('results')).toBeVisible();
  await expect(page.getByTestId('calculator')).toBeHidden();
  await expect(page.getByTestId('site-footer')).toBeHidden();
});

test('the help guide names everything on the calculator, and the help links open it', async ({ page }) => {
  await page.goto(address);
  const names = await page.locator('#calculator-form').locator('legend, label[for], .toggle span, option, button')
    .or(page.locator('#results dl div:not(.head) dt'))
    .or(page.locator('#result-actions button'))
    .evaluateAll((elements) => elements.map((element) => [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.data).join('').trim()));
  expect(names.length).toBeGreaterThan(20);
  for (const [link, section] of [['help-form', 'fill-in'], ['help-result', 'read-result'], ['help-levels', 'compare-levels'], ['nav-help', '']]) {
    await page.goto(address);
    await page.getByTestId(link).click();
    await expect(page).toHaveURL(`${address}/help${section && `#${section}`}`);
    if (section) await expect(page.locator(`#${section}`)).toBeInViewport();
  }
  const guide = await page.getByTestId('main-content').textContent();
  expect(names.filter((name) => !guide.includes(name)), 'explain these in help.html').toEqual([]);
});

test('every section that the app opens exists', async ({ page }) => {
  await page.goto(`${address}/app-help`);
  // Made from app/guide in tdee-calculator. Released apps and people use these addresses, so never remove one.
  const sections = ['start', 'tour', 'what-you-track', 'help', 'glossary', 'log-food', 'barcode', 'vitamins-and-minerals', 'meal-plan', 'recipes', 'shopping-list', 'workouts', 'exercises', 'kinds-of-cardio', 'training-plans', 'training-stats', 'profile-card', 'weight', 'goal', 'talk-to-a-professional', 'learn-from-your-log', 'measurements', 'mood', 'sleep', 'heart-rate', '5-km-time', 'insights', 'trends-and-forecasts', 'progress-pictures', 'coach-report', 'apple-health', 'apple-watch', 'widgets', 'reminders', 'plus-and-pro', 'themes-and-points', 'achievements', 'rating', 'another-device', 'account', 'your-data', 'problems'];
  for (const id of sections) await expect(page.locator(`h2[id="${id}"]`), id).toBeVisible();
  const links = await page.getByTestId('contents').getByRole('link').evaluateAll((items) => items.map((item) => item.hash.slice(1)));
  expect(links).toEqual(sections);
});

test('the glossary explains its words, each with an address and a source for advice', async ({ page }) => {
  // Released apps and other pages link to these addresses, so never remove one.
  await page.goto(`${address}/glossary#rir`);
  await expect(page.locator('#rir')).toBeInViewport();
  for (const id of ['tdee', 'bmr', 'deficit', 'macros', 'superset', 'one-rep-max', 'hiit', 'plateau', 'body-fat', 'points']) await expect(page.locator(`dt#${id} + dd`), id).not.toBeEmpty();
  for (const term of await page.locator('dd', { hasText: 'advises' }).all()) await expect(term.getByRole('link')).toHaveAttribute('href', /^https:/);
  await page.getByTestId('topic-cardio').click();
  await expect(page.locator('#topic-cardio')).toBeInViewport();
  await page.goto(`${address}/app`);
  await page.getByTestId('app-glossary').click();
  await expect(page).toHaveURL(/\/glossary$/);
});

test('the app’s page doesn’t promise a download before there is one', async ({ page }) => {
  await page.goto(`${address}/app`);
  await expect(page.getByTestId('app-status')).toContainText('not in the App Store yet');
  await expect(page.locator('a[href*="apps.apple.com"]')).toHaveCount(0);
  await page.getByTestId('app-guide').click();
  await expect(page).toHaveURL(/\/app-help$/);
});

test('a theme stays on every page, and the usual look can come back', async ({ page }) => {
  await page.goto(address);
  const root = page.locator('html');
  const color = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const usual = await color();
  await expect(root).toHaveAttribute('data-theme', 'storm');
  await page.getByTestId('theme-button').click();
  await expect(page.getByTestId('theme-storm')).toBeChecked();
  await expect(page.getByTestId('themes').getByRole('radio')).toHaveCount(THEMES.length);
  await page.getByTestId('theme-midnight').check();
  await expect(root).toHaveAttribute('data-theme', 'midnight');
  await page.getByTestId('themes-done').click();
  await expect(page.getByTestId('themes')).toBeHidden();
  await expect(page.getByTestId('theme-button')).toBeFocused();
  await page.goto(`${address}/nutrition`);
  await expect(root).toHaveAttribute('data-theme', 'midnight');
  expect(await color()).not.toBe(usual);
  await page.getByTestId('theme-button').click();
  await page.getByTestId('theme-greens').check();
  await page.reload();
  // Fresh greens is a choice like any other, though its colors come from styles.css.
  await expect(root).not.toHaveAttribute('data-theme');
  expect(await color()).toBe('rgb(197, 234, 166)');
  await page.getByTestId('theme-button').click();
  await expect(page.getByTestId('theme-greens')).toBeChecked();
  await page.getByTestId('theme-storm').check();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'storm');
  expect(await color()).toBe(usual);
  expect(await page.evaluate(() => localStorage.getItem('tdee-theme'))).toBeNull();
});

test('a theme that no longer exists gives the usual look', async ({ page }) => {
  await page.goto(address);
  await page.evaluate(() => localStorage.setItem('tdee-theme', 'gone'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'storm');
});

test('Thunderstorm shows without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(address);
  expect(await page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor)).toBe('rgb(24, 26, 42)');
  await context.close();
});

test('the logo wears the colors of each theme', async ({ page }) => {
  await page.goto(address);
  const rgb = (hex) => `rgb(${hex.slice(1).match(/../g).map((part) => parseInt(part, 16)).join(', ')})`;
  const logo = () => page.getByTestId('logo').evaluate((svg) => [...svg.children].map((shape) => getComputedStyle(shape).fill));
  await page.getByTestId('theme-button').click();
  for (const { id, colors: [background, card, ink, accent] } of THEMES) {
    await page.getByTestId(`theme-${id}`).check();
    expect(await logo(), id).toEqual([id === 'greens' ? background : accent, card, ink].map(rgb));
  }
});

test('every theme can be read', async ({ page }) => {
  test.setTimeout(320_000);
  // The darkest spot of a pattern counts as the whole background, because axe can't measure text on a pattern.
  const style = 'html[data-theme] body{background:color-mix(in srgb,var(--leaf) 18%,var(--pear))!important}*{transition:none!important}';
  const found = [];
  const check = async (where) => {
    const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    found.push(...violations.flatMap(({ nodes }) => nodes.map(({ target, any }) => `${where}: ${target} ${any[0]?.message}`)));
  };
  for (const path of ['', '/dashboard', '/tdee-chart', '/help']) {
    if (path) await page.goto(address + path); else await fillIn(page);
    await page.addStyleTag({ content: style }).catch(() => page.evaluate((css) => { const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets = [sheet]; }, style));
    for (const { id } of THEMES) {
      await page.evaluate((theme) => { if (theme === 'greens') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme; }, id);
      await check(`${id} ${path || '/'}`);
    }
  }
  await page.getByTestId('theme-button').click();
  await check('the list');
  expect(found).toEqual([]);
});

test('a dark theme prints black on white', async ({ page }) => {
  await page.goto(address);
  await page.evaluate(() => localStorage.setItem('tdee-theme', 'terminal'));
  await fillIn(page);
  await page.emulateMedia({ media: 'print' });
  const look = await page.getByTestId('results').evaluate((element) => [element, document.body].map((one) => { const { color, backgroundColor, backgroundImage } = getComputedStyle(one); return { color, backgroundColor, backgroundImage }; }));
  for (const { color, backgroundImage } of look) expect([color, backgroundImage]).toEqual(['rgb(17, 17, 17)', 'none']);
  expect(look[1].backgroundColor).toBe('rgb(255, 255, 255)');
});

test('badges come for using the site, and say so in one line at the end', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 10, 15)); // no special day and no mealtime, 10 in the morning in New York
  await calculate(page);
  await expect(page.getByTestId('badge-news')).toContainText('New badges: ');
  await page.goto(address);
  await page.getByTestId('activity').selectOption('light');
  await page.getByTestId('activity').selectOption('sedentary');
  await page.getByTestId('activity').selectOption('active');
  await page.getByTestId('units-imperial').check();
  await expect(page.getByTestId('badge-news')).toContainText('Speaks Both and 6 more');
  await page.getByTestId('badge-news-open').click();
  await expect(page.getByTestId('badges-total')).toHaveText(`7 of ${BADGES.length}`);
  for (const id of ['web-first', 'web-levels', 'web-units']) await expect(page.getByTestId(`badge-${id}`)).toHaveClass(/have/);
  // What was seen isn't told again.
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('badge-news')).toHaveCount(0);
});

test('a page counts as read at its end, and a source when it is looked up', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 10, 15)); // no special day and no mealtime, 10 in the morning in New York
  await page.goto(`${address}/nutrition`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  expect((await badges(page)).had).not.toContain('read:nutrition');
  await page.getByTestId('calculate-link').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('badge-news')).toContainText('Balanced Plate and 3 more');
  await page.getByTestId('cite-1').click();
  await expect(page).toHaveURL(/references#/);
  await expect(page.getByTestId('badge-news')).toContainText('Starter Plate and 5 more');
});

test('coming back counts months, and a special day counts on that day', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 13, 15));
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  expect(Object.keys((await badges(page)).earned)).toEqual(['web-day-sat', 'web-month-mar']);
  await page.clock.setFixedTime(new Date(2027, 2, 14, 15));
  await page.reload();
  await expect(page.getByTestId('badge-news')).toContainText('Slice of Pi and 3 more');
  await page.clock.setFixedTime(new Date(2027, 3, 2, 15));
  await page.reload();
  await expect(page.getByTestId('badge-news')).toContainText('Starter Plate and 7 more');
  expect((await badges(page)).earned).toMatchObject({ 'web-pi': '2027-03-14', 'web-months-2': '2027-04-02' });
});

test('every badge can be earned, and its picture is there', async ({ page }) => {
  await page.goto(`${address}/badges`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  const pages = ['about', 'activity-multipliers', 'app', 'app-help', 'find-your-maintenance-calories', 'glossary', 'help', 'how-tdee-is-calculated', 'nutrition', 'references', 'tdee-chart'];
  const cites = await page.evaluate(() => fetch('/references').then((answer) => answer.text())).then((html) => [...html.matchAll(/<li id="([^"]+)" data-short/g)].map(([, id]) => id));
  // The headings of the built pages, so that a part that was renamed or taken out fails here.
  const parts = await page.evaluate((paths) => Promise.all(paths.map(async (path) => {
    const read = new DOMParser().parseFromString(await fetch(`/${path}`).then((answer) => answer.text()), 'text/html');
    return [...read.querySelectorAll('main.article h2')].map((h2) => `part:${path}/${h2.id || h2.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
  })).then((all) => all.flat()), pages);
  // Only what the site itself can note. The keys have to be the ones that the pages send.
  await page.evaluate((had) => localStorage.setItem('tdee-badges', JSON.stringify({ earned: {}, had })), [
    ...pages.map((one) => `read:${one}`), ...cites.map((one) => `cite:${one}`), ...THEMES.flatMap(({ id, group }) => [`theme:${id}`, `group:${group}`]),
    ...['calculate', 'copy', 'print', 'clear', 'source', 'dark', 'shown', 'shared'].map((one) => `did:${one}`),
    ...Array.from({ length: 12 }, (_, month) => [`month:2026-${month + 1}`, `calcmonth:2026-${month + 1}`]).flat(), ...Array.from({ length: 26 }, (_, week) => `week:${week}`),
    ...['year:2026', 'year:2027', 'year:2028', 'did:dashboard', 'did:graphs'], ...cites.map((one) => `study:${one}`), ...parts,
    ...BADGES.filter(({ counts }) => /^(weekday|season|time):/.test(counts)).map(({ counts }) => counts), ...BADGES.filter(({ counts }) => counts.startsWith('date:')).map(({ counts }) => counts),
  ]);
  await page.goto(address);
  await fillIn(page);
  for (const level of ['light', 'sedentary', 'active']) await page.getByTestId('activity').selectOption(level);
  await page.getByTestId('units-imperial').check();
  await page.goto(`${address}/badges`);
  await expect(page.getByTestId('badges-total')).toHaveText(`${BADGES.length} of ${BADGES.length}`);
  const missing = await page.evaluate((ids) => Promise.all(ids.map(async (id) => ((await fetch(`/badges/${id}.webp`)).ok ? '' : id))), BADGES.map(({ id }) => id));
  expect(missing.filter(Boolean)).toEqual([]);
});

test('a part counts when somebody stays at its end, not when they scroll past', async ({ page }) => {
  await page.goto(`${address}/help`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  const last = await page.evaluate(() => { let end = document.getElementById('badges'); while (end.nextElementSibling?.tagName !== 'H2') end = end.nextElementSibling; end.id = 'end-of-badges'; scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }); return end.id; });
  await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant', block: 'center' }), last);
  await expect.poll(async () => (await badges(page)).had).toContain('part:help/badges');
  expect((await badges(page)).had).not.toContain('part:help/fill-in');
  expect(Object.keys((await badges(page)).earned)).toContain(BADGES.find(({ counts }) => counts === 'part:help/badges').id);
});

test('somebody with older badges hears once that there are new ones', async ({ page }) => {
  await page.goto(address);
  await page.evaluate(() => localStorage.setItem('tdee-badges', JSON.stringify({ earned: { 'web-first': '2026-12-29' }, had: ['did:calculate'], told: 1 })));
  await page.goto(`${address}/about`);
  await expect(page.getByTestId('badge-news')).toContainText(`${BADGES.filter(({ set }) => set > 1).length} badges are new on this site`);
  await page.getByTestId('badge-news-close').click();
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  expect((await badges(page)).told).toBe(Math.max(...BADGES.map(({ set }) => set)));
  await expect(page.getByText('are new on this site')).toHaveCount(0);
});

test('a save that cannot be read is left alone, and a newer one keeps what this page does not know', async ({ page }) => {
  await page.goto(address);
  await page.evaluate(() => localStorage.setItem('tdee-badges', '{"earned":'));
  await fillIn(page);
  expect(await page.evaluate(() => localStorage.getItem('tdee-badges'))).toBe('{"earned":');
  await page.goto(`${address}/badges`);
  await expect(page.getByTestId('badges-broken')).toBeVisible();
  await page.goto(`${address}/dashboard`);
  await expect(page.getByTestId('tile-badges')).toHaveText(`0 of ${BADGES.length}`);
  await page.evaluate(() => localStorage.setItem('tdee-badges', JSON.stringify({ earned: { 'web-later': '2026-12-29' }, later: 1, had: [] })));
  await fillIn(page);
  const saved = await badges(page);
  expect([saved.later, saved.earned['web-later'], Object.keys(saved.earned)]).toEqual([1, '2026-12-29', expect.arrayContaining(['web-later', 'web-first'])]);
});

test('badges read well with every kind of theme', async ({ page }) => {
  await fillIn(page);
  for (const theme of ['greens', 'midnight', 'blueprint', 'gingham']) {
    await page.evaluate((id) => localStorage.setItem('tdee-theme', id), theme);
    await page.goto(`${address}/badges`);
    await expect(page.getByTestId('badges-best').getByRole('img')).toHaveCount(0); // The name is below each picture.
    await expect(page.getByTestId('badge-show-web-first')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0].html]), theme).toEqual([]);
  }
});
