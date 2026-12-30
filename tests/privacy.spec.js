// Runs the real script at the real addresses, with every answer coming from this computer.
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const PUBLISHER = 'ca-pub-0000000000000000';

/** Opens the main site as a visitor, or another site at its real address. Returns the Google addresses that the page asked for. */
async function visit(page, { ads = false, robot = false, signal = false, later = false, clarity = '', place = '', blocked = false, path = '/', host = 'o0lp.com', folder = 'home' } = {}) {
  const google = [];
  await page.context().route(/^https:/, async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== host) { google.push(url.hostname + url.pathname); if (blocked) return route.abort(); return route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: '' }); }
    const response = await route.fetch({ url: `http://localhost:4173${url.pathname}`, headers: { ...route.request().headers(), host: `${folder}.localhost:4173` } });
    if ((later || clarity || place) && url.pathname === '/') {
      const html = (await response.text()).replace('</body>', `${place}</body>`).replace(/data-ads="\w+"/, (ads) => `${ads}${clarity ? ` data-clarity="${clarity}" data-ignore="friend"` : ''}`);
      return route.fulfill({ response, body: later ? html.replace(/data-ads="\w+"/, `data-ads="${later}" data-ask="later"`) : html });
    }
    if (url.pathname !== '/shared/site.js') return route.fulfill({ response });
    const body = (await response.text()).replace(/PUBLISHER_ID = '[^']*'/, `PUBLISHER_ID = '${ads ? PUBLISHER : ''}'`);
    return route.fulfill({ response, body });
  });
  await page.addInitScript(({ robot, signal }) => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => robot });
    Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => signal, configurable: true });
  }, { robot, signal });
  await page.goto(`https://${host}${path}`);
  await page.waitForLoadState('networkidle');
  return google;
}
const ANALYTICS = 'www.googletagmanager.com/gtag/js';
const ADS = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const message = (page) => page.getByTestId('privacy-message');

test('a visitor outside Europe is counted without a question', async ({ page }) => {
  expect(await visit(page)).toEqual([ANALYTICS]);
  await expect(message(page)).toHaveCount(0);
});

test('a site can keep parts of its addresses from Analytics', async ({ page }) => {
  await visit(page);
  const locations = () => page.evaluate(() => window.dataLayer.map((call) => [...call]).filter(([name]) => name === 'config').map(([, , options]) => options.page_location));
  await page.evaluate(() => {
    history.replaceState(null, '', '/?token=1&page=2#details=mine');
    const script = Object.assign(document.createElement('script'), { src: '/shared/site.js?ignore' });
    script.dataset.ignore = 'sandbox token';
    document.head.append(script);
  });
  await expect.poll(async () => (await locations()).at(-1)).toBe('https://o0lp.com/?page=2');
});

test.describe('in Europe, on a site where nothing may cover the page', () => {
  test.use({ timezoneId: 'Europe/Berlin' });
  test('nobody is asked or counted until they choose it', async ({ page }) => {
    const google = await visit(page, { later: 'false' });
    expect(google).toEqual([]);
    await expect(message(page)).toHaveCount(0);
    await page.getByTestId('privacy-choices').click();
    await page.getByTestId('privacy-granted').click();
    await expect.poll(() => google).toEqual([ANALYTICS]);
    await expect(message(page)).toHaveCount(0);
  });
});

test('an automated browser is never counted and sees no ads', async ({ page }) => {
  expect(await visit(page, { ads: true, robot: true })).toEqual([]);
});

test('a browser that sends Global Privacy Control is not counted', async ({ page }) => {
  expect(await visit(page, { signal: true })).toEqual([]);
  await expect(message(page)).toHaveCount(0);
});

test('a visitor can turn counting off, which also deletes the cookies', async ({ page, context }) => {
  const google = await visit(page);
  await context.addCookies([{ name: '_ga', value: 'x', domain: '.o0lp.com', path: '/' }]);
  google.length = 0;
  await page.getByTestId('privacy-choices').click();
  await page.getByTestId('privacy-denied').click();
  await expect(message(page)).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(google).toEqual([]);
  const cookies = await context.cookies('https://softly.o0lp.com');
  expect(cookies.map(({ name, value }) => `${name}=${value}`)).toEqual(['o0lp_privacy=denied']);
});

// A cookie for o0lp.com is refused on another domain, so the choice would be forgotten there.
for (const host of ['bidcarver.com', 'fetchlystudio.com', 'manyskiesweather.com', 'sportscardle.com', 'tdeefit.com', 'testersplayground.com']) {
  test(`on ${host}, visitors are counted and can turn it off for that domain`, async ({ page, context }) => {
    const google = await visit(page, { host });
    expect(google).toEqual([ANALYTICS]);
    expect(await page.evaluate(() => window.dataLayer.map((call) => [...call]).find(([name]) => name === 'config')[2].cookie_domain)).toBe(host);
    await context.addCookies([{ name: '_ga', value: 'x', domain: `.${host}`, path: '/' }]);
    google.length = 0;
    await page.getByTestId('privacy-choices').click();
    await page.getByTestId('privacy-denied').click();
    await expect(message(page)).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    expect(google).toEqual([]);
    expect((await context.cookies(`https://www.${host}`)).map(({ name, value }) => `${name}=${value}`)).toEqual(['o0lp_privacy=denied']);
  });
}

// The same answer turns off personalized ads, so the question has to say so.
test('the question names ads where the answer is about them', async ({ page }) => {
  await visit(page, { ads: true });
  await page.getByTestId('privacy-choices').click();
  await expect(message(page)).toContainText('to count visits, and what you visited before to choose ads? It works');
  await page.context().unrouteAll();
  await visit(page);
  await page.getByTestId('privacy-choices').click();
  await expect(message(page)).toContainText('to count visits? It works');
});

test.describe('Microsoft Clarity', () => {
  const CLARITY = 'www.clarity.ms/tag/abcde12345';
  const calls = (page) => page.evaluate(() => (window.clarity?.q ?? []).map((call) => [...call]));

  test('records only on a page that has its id, and is told to use no cookies', async ({ page }) => {
    const asked = await visit(page, { clarity: 'abcde12345' });
    await expect.poll(() => [...asked].sort()).toEqual([CLARITY, ANALYTICS].sort());
    expect(await calls(page)).toEqual([['consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }]]);
    // Without this, the answer sets a cookie for clarity.ms.
    await expect(page.locator('script[src*="clarity.ms"]')).toHaveAttribute('crossorigin', 'anonymous');
    await page.context().unrouteAll();
    expect(await visit(page, { clarity: 'not an id' })).toEqual([ANALYTICS]);
  });

  test('waits until nothing private is in the address', async ({ page }) => {
    const asked = await visit(page, { clarity: 'abcde12345', path: '/?friend=secret#moved=cards' });
    await page.waitForTimeout(1200);
    expect(asked).toEqual([ANALYTICS]);
    await page.evaluate(() => history.replaceState(null, '', '/?friend=secret'));
    await page.waitForTimeout(1200);
    expect(asked).toEqual([ANALYTICS]);
    await page.evaluate(() => history.replaceState(null, '', '/'));
    await expect.poll(() => asked).toEqual([ANALYTICS, CLARITY]);
  });

  test('stops for everyone who says no, and its cookies go', async ({ page, context }) => {
    const asked = await visit(page, { clarity: 'abcde12345' });
    await context.addCookies(['_clck', '_clsk'].map((name) => ({ name, value: 'x', domain: '.o0lp.com', path: '/' })));
    await page.getByTestId('privacy-choices').click();
    await expect(message(page)).toContainText('Microsoft Clarity');
    asked.length = 0;
    await page.getByTestId('privacy-denied').click();
    await expect(message(page)).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(700);
    expect(asked).toEqual([]);
    expect((await context.cookies('https://o0lp.com')).map(({ name }) => name)).toEqual(['o0lp_privacy']);
  });

  // Clarity copies what Google is told, so this must not reach Google where Clarity runs.
  test('gets no permission for cookies from the answer to Google', async ({ page }) => {
    const asked = await visit(page, { clarity: 'abcde12345' });
    await page.getByTestId('privacy-choices').click();
    asked.length = 0;
    await page.getByTestId('privacy-granted').click();
    await expect.poll(() => [...asked].sort()).toEqual([CLARITY, ANALYTICS].sort());
    expect(await page.evaluate(() => window.dataLayer.map((call) => [...call]).filter(([name, kind]) => name === 'consent' && kind === 'update'))).toEqual([]);
  });

  test('never records an automated browser or one with Global Privacy Control', async ({ page }) => {
    for (const options of [{ robot: true }, { signal: true }]) {
      expect(await visit(page, { clarity: 'abcde12345', ...options })).toEqual([]);
      await page.waitForTimeout(700);
      expect(await calls(page)).toEqual([]);
      await page.context().unrouteAll();
    }
  });

  test.describe('in Europe', () => {
    test.use({ timezoneId: 'Europe/Paris' });
    test('never records, not even somebody who allows Analytics', async ({ page }) => {
      const asked = await visit(page, { clarity: 'abcde12345' });
      await expect(message(page)).not.toContainText('Clarity');
      await page.getByTestId('privacy-granted').click();
      await expect.poll(() => asked).toEqual([ANALYTICS]);
      await page.waitForTimeout(700);
      expect(asked).toEqual([ANALYTICS]);
    });
  });
});

test('an address that isn’t ours is never counted', async ({ page }) => {
  expect(await visit(page, { host: 'noto0lp.com' })).toEqual([]);
});

test('ads load only on pages that allow them', async ({ page }) => {
  expect((await visit(page, { ads: true })).sort()).toEqual([ADS, ANALYTICS]);
  expect(await visit(page, { ads: true, path: '/privacy' })).not.toContain(ADS);
});

test('only guides and articles can show a full-screen ad, and never before a download', async ({ page }) => {
  // Google opens one from a link without this attribute.
  const open = page.locator('a[href]:not([data-google-vignette="false"])');
  for (const [folder, path] of [['home', '/'], ['tdee-fit', '/'], ['softly', '/'], ['fetchly-studio', '/download'], ['bidcarver', '/']]) {
    expect(await visit(page, { ads: true, folder, path }), `${folder}${path}`).toContain(ADS);
    await expect(open, `${folder}${path}`).toHaveCount(0);
  }
  for (const [folder, path] of [['tdee-fit', '/help'], ['softly', '/docs/getting-started'], ['fetchly-studio', '/guide/import'], ['bidcarver', '/guide'], ['bidcarver', '/guide/bid']]) {
    expect(await visit(page, { ads: true, folder, path }), `${folder}${path}`).toContain(ADS);
    expect(await open.count(), `${folder}${path}`).toBeGreaterThan(0);
    await expect(page.locator('a[href*="/download"]:not([data-google-vignette="false"])'), `${folder}${path}`).toHaveCount(0);
  }
});

test('a link that a script adds later can’t open a full-screen ad either', async ({ page }) => {
  await visit(page, { ads: true });
  const mark = await page.evaluate(() => {
    const link = Object.assign(document.createElement('a'), { href: '#later', textContent: 'Later' });
    document.body.append(link);
    link.click();
    return link.dataset.googleVignette;
  });
  expect(mark).toBe('false');
});

test.describe('a place for an ad', () => {
  const PLACE = '<aside data-testid="place" data-ad-slot="1234567890" data-ad-size="300x600" hidden></aside>';
  const place = (page) => page.getByTestId('place');
  const status = (page, value) => page.evaluate((value) => { document.querySelector('ins').dataset.adStatus = value; }, value);
  const call = (page) => page.evaluate(() => window.o0lpAd(document.querySelector('[data-testid="place"]')));

  test('is filled once, with a label, and goes away when no ad comes', async ({ page }) => {
    await visit(page, { ads: true, place: PLACE });
    await expect(place(page)).toBeVisible();
    await expect(place(page)).toHaveText('Advertisements');
    await expect(page.locator('ins')).toHaveAttribute('data-ad-client', PUBLISHER);
    await expect(page.locator('ins')).toHaveAttribute('data-ad-slot', '1234567890');
    await expect(page.locator('ins')).toHaveCSS('height', '600px');
    expect(await call(page)).toBe(true);
    expect(await page.evaluate(() => window.adsbygoogle.length)).toBe(1);
    await status(page, 'filled');
    await expect(place(page)).toBeVisible();
    await status(page, 'unfilled');
    await expect(place(page)).toBeHidden();
  });

  test('stays hidden without a number, with ads off, for an automated browser and where the styles leave it out', async ({ page }) => {
    for (const options of [{ ads: true, place: PLACE.replace('1234567890', '') }, { place: PLACE }, { ads: true, robot: true, place: PLACE }, { ads: true, place: `<div style="display:none">${PLACE}</div>` }]) {
      await visit(page, options);
      expect(await call(page), JSON.stringify(options)).toBe(false);
      await expect(place(page)).toBeHidden();
      await expect(page.locator('ins')).toHaveCount(0);
      await page.context().unrouteAll();
    }
  });

  test('leaves no gap behind an ad blocker', async ({ page }) => {
    await visit(page, { ads: true, blocked: true, place: PLACE });
    await expect(place(page)).toBeHidden();
  });

  test('leaves no gap when Google’s script does nothing', async ({ page }) => {
    await visit(page, { ads: true, place: PLACE });
    await expect(place(page)).toBeVisible();
    await expect(place(page)).toBeHidden({ timeout: 12_000 });
  });

  test('loads nothing before the page asks, on a site with ads later', async ({ page }) => {
    const google = await visit(page, { ads: true, later: 'later', place: PLACE });
    expect(google).toEqual([ANALYTICS]);
    await expect(place(page)).toBeHidden();
    expect(await call(page)).toBe(true);
    await expect.poll(() => google).toEqual([ANALYTICS, ADS]);
    await expect(place(page)).toBeVisible();
    await expect(page.locator('a[href]:not([data-google-vignette="false"])')).toHaveCount(0);
  });

  test.describe('in Europe', () => {
    test.use({ timezoneId: 'Europe/Berlin' });
    test('Google asks only once the first ad comes, on a site with ads later', async ({ page }) => {
      const google = await visit(page, { ads: true, later: 'later', place: PLACE });
      expect(google).toEqual([]);
      await page.getByTestId('privacy-choices').click();
      await expect(message(page)).toHaveCount(1);
      await page.reload();
      expect(await call(page)).toBe(true);
      await expect.poll(() => google).toEqual([ADS]);
      const waiting = () => page.evaluate(() => window.googlefc.callbackQueue.length);
      expect(await waiting()).toBe(1);
      await page.getByTestId('privacy-choices').click();
      expect(await waiting()).toBe(2);
      await expect(message(page)).toHaveCount(0);
    });

    test('a place can wait, so that Google’s question doesn’t come up there', async ({ page }) => {
      const google = await visit(page, { ads: true, later: 'later', place: PLACE.replace('hidden', 'data-ad-ask="false" hidden') });
      expect(await call(page)).toBe(false);
      await expect(place(page)).toBeHidden();
      expect(google).toEqual([]);
      await page.evaluate(() => { delete document.querySelector('[data-testid="place"]').dataset.adAsk; });
      expect(await call(page)).toBe(true);
      await expect.poll(() => google).toEqual([ADS]);
    });

    test('a site can leave out ads there, and then Google asks nothing', async ({ page }) => {
      const google = await visit(page, { ads: true, later: 'later" data-ads-europe="false', place: PLACE });
      expect(await call(page)).toBe(false);
      await expect(place(page)).toBeHidden();
      await page.getByTestId('privacy-choices').click();
      await expect(message(page)).toBeVisible();
      expect(google).toEqual([]);
    });
  });
});

test('Google can check that the ads are ours', async ({ page, request }) => {
  const { adsensePublisherId: id } = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
  expect(id).toMatch(/^ca-pub-\d{16}$/);
  // Google looks at the main domain, so a site at a domain of its own has the lists too.
  for (const [site, name] of [['home', 'ads.txt'], ['home', 'app-ads.txt'], ['bidcarver', 'ads.txt'], ['bidcarver', 'app-ads.txt'], ['fetchly-studio', 'ads.txt'], ['fetchly-studio', 'app-ads.txt'], ['tdee-fit', 'ads.txt'], ['tdee-fit', 'app-ads.txt']]) {
    const list = await request.get(`http://localhost:4173/${name}`, { headers: { host: `${site}.localhost:4173` } });
    expect(await list.text(), `${name} of ${site}`).toBe(`google.com, ${id.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
  }
  await page.goto('http://home.localhost:4173/');
  await expect(page.locator('meta[name="google-adsense-account"]')).toHaveAttribute('content', id);
  await page.goto('http://soon.localhost:4173/');
  await expect(page.locator('meta[name="google-adsense-account"]')).toHaveCount(0);
});

test.describe('in Europe', () => {
  test.use({ timezoneId: 'Europe/Copenhagen' });

  test('nothing loads until the visitor allows it', async ({ page }) => {
    const google = await visit(page);
    expect(google).toEqual([]);
    await page.getByTestId('privacy-granted').click();
    await expect.poll(() => google).toEqual([ANALYTICS]);
    await expect(message(page)).toHaveCount(0);
  });

  test('saying no is remembered', async ({ page }) => {
    const google = await visit(page);
    await page.getByTestId('privacy-denied').click();
    await expect(message(page)).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(google).toEqual([]);
    await expect(message(page)).toHaveCount(0);
  });

  test('with ads on, Google asks instead, and counting waits for its answer', async ({ page }) => {
    const google = await visit(page, { ads: true });
    expect(google).toEqual([ADS]);
    await expect(message(page)).toHaveCount(0);
    const answer = (status) => page.evaluate((status) => {
      const { googlefc } = window;
      googlefc.ConsentModePurposeStatusEnum = { UNKNOWN: 0, GRANTED: 1, DENIED: 2, NOT_APPLICABLE: 3, NOT_CONFIGURED: 4 };
      googlefc.getGoogleConsentModeValues = () => ({ analyticsStoragePurposeConsentStatus: status });
      googlefc.callbackQueue.forEach((entry) => entry.CONSENT_MODE_DATA_READY?.());
    }, status);
    await answer(2);
    expect(google).toEqual([ADS]);
    await answer(1);
    await expect.poll(() => google).toEqual([ADS, ANALYTICS]);
  });
});

test.describe('the tour in Europe', () => {
  test.use({ timezoneId: 'Europe/Berlin' });
  const tour = (page) => page.getByTestId('tour-question');

  test('it waits for the answer to our own question', async ({ page }) => {
    await visit(page, { later: 'false' });
    await expect(tour(page), 'nothing is asked here, so it comes at once').toBeVisible();
    await page.evaluate(() => localStorage.clear());
    await page.context().unrouteAll();
    await visit(page, { host: 'game-starter-kit.o0lp.com', folder: 'game-starter-kit' });
    await expect(message(page)).toBeVisible();
    expect(await page.evaluate(() => Promise.race([window.o0lpAnswered.then(() => 'answered'), new Promise((done) => setTimeout(done, 300, 'open'))]))).toBe('open');
  });

  test('it waits for the answer to Google’s question', async ({ page }) => {
    await visit(page, { ads: true });
    await page.waitForTimeout(1000);
    await expect(tour(page)).toHaveCount(0);
    await page.evaluate(() => {
      Object.assign(window.googlefc, { ConsentModePurposeStatusEnum: { GRANTED: 1, NOT_APPLICABLE: 3 }, getGoogleConsentModeValues: () => ({ analyticsStoragePurposeConsentStatus: 2 }) });
      window.googlefc.callbackQueue.forEach(({ CONSENT_MODE_DATA_READY }) => CONSENT_MODE_DATA_READY?.());
    });
    await expect(tour(page)).toBeVisible();
  });
});
