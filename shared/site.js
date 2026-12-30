// Analytics, ads and privacy choices for every o0lp site. The build fills in the two ids from config.json.
// Pages load it with <script src="/shared/site.js" data-ads="true|false" defer></script>.
// data-ads="later" loads nothing of Google's ads, nor its question in Europe, until the page calls o0lpAd().
// <aside data-ad-slot="1234567890" data-ad-size="300x250" hidden></aside> is a place for an ad. See docs/google.md.
// data-full-screen-ads="true" lets a page show Google's full-screen ads. Without it, none of its links can open one.
// data-clarity="the project's id" also records how visitors use the page, with Microsoft Clarity and never in Europe. See docs/google.md.
// data-ignore="one two" leaves those query parameters out of the address that Analytics gets.
(() => {
  const ANALYTICS_ID = '__ANALYTICS_ID__';
  const PUBLISHER_ID = '__PUBLISHER_ID__';
  // The EEA, the UK and Switzerland, where visitors must agree before anything is stored.
  const CONSENT_REGIONS = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');

  const script = document.currentScript;
  // Our domains. A cookie can't be shared between them, so each has its own privacy choice and its own Analytics cookies.
  const domain = ['o0lp.com', 'bidcarver.com', 'fetchlystudio.com', 'manyskiesweather.com', 'sportscardle.com', 'tdeefit.com', 'testersplayground.com'].find((name) => location.hostname === name || location.hostname.endsWith(`.${name}`));
  const live = Boolean(domain);
  const ads = script.dataset.ads === 'true' && PUBLISHER_ID !== '';

  // Google tells the region from the visitor's address, which a page can't see. The time zone decides only whether to ask first.
  // A browser that hides its time zone gets the question too.
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const askFirst = !zone || /^(Etc\/|UTC|GMT|Europe\/|Arctic\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta|America\/(Cayenne|Guadeloupe|Martinique|Marigot|St_Barthelemy)|Indian\/(Mayotte|Reunion))/.test(zone);

  // data-ads-europe="false" is for a site where not even Google's question may cover the page. Whoever would get it sees no ads.
  const adsLater = script.dataset.ads === 'later' && PUBLISHER_ID !== '' && !(askFirst && script.dataset.adsEurope === 'false');

  // One answer covers every subdomain of a domain.
  const readChoice = () => document.cookie.match(/(?:^|; )o0lp_privacy=(granted|denied)/)?.[1];
  const saveChoice = (choice) => {
    document.cookie = `o0lp_privacy=${choice}; path=/; max-age=15552000; samesite=lax${live ? `; domain=${domain}; secure` : ''}`;
  };
  const choice = readChoice();
  const refused = choice === 'denied' || (!choice && navigator.globalPrivacyControl === true);
  // With ads on, Google's own message asks visitors in Europe, because ads there need a consent tool that Google certified.
  let googleAsks = ads && askFirst;

  const load = (src, failed) => {
    const element = document.createElement('script');
    if (failed) element.addEventListener('error', failed);
    element.async = true;
    element.src = src;
    // Asked for this way, Microsoft's answer can't leave its CLID cookie behind (seen 2026-12-30).
    if (/adsbygoogle|clarity\.ms/.test(src)) element.crossOrigin = 'anonymous';
    document.head.append(element);
  };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  let analyticsLoaded = false;
  function loadAnalytics() {
    if (analyticsLoaded) return;
    analyticsLoaded = true;
    gtag('js', new Date());
    const address = new URL(location.href);
    for (const name of (script.dataset.ignore ?? '').split(' ').filter(Boolean)) address.searchParams.delete(name);
    // What a site hands over to the contact form is for the form only.
    address.hash = '';
    gtag('config', ANALYTICS_ID, { page_location: address.href, cookie_domain: domain, allow_google_signals: false });
    load(`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`);
  }

  // Microsoft Clarity records where visitors tap, scroll and leave. Europe is left out, so nobody has to be asked there.
  const clarity = /^[a-z0-9]{6,20}$/.test(script.dataset.clarity ?? '') && !askFirst;

  function loadClarity() {
    // Clarity keeps the whole address, so it waits until the page has taken out what is private.
    const names = (script.dataset.ignore ?? '').split(' ').filter(Boolean);
    const parameters = new URLSearchParams(location.search);
    if (document.readyState !== 'complete' || location.hash || names.some((name) => parameters.has(name))) { setTimeout(loadClarity, 500); return; }
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    // Without cookies, and nothing for Microsoft's ads: learn.microsoft.com/clarity/setup-and-installation/clarity-consent-api-v2 (2026-12-30).
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    load(`https://www.clarity.ms/tag/${script.dataset.clarity}`);
  }

  // Google shows a full-screen ad when somebody follows a link, unless the link has this attribute: support.google.com/adsense/answer/17016693 (2026-12-29).
  // A download never waits for one, on any page.
  function keepLinksFree() {
    const free = script.dataset.fullScreenAds === 'true' ? 'a[download], a[href*="/download"]' : 'a[href]';
    const mark = (link) => { link.dataset.googleVignette = 'false'; };
    document.querySelectorAll(free).forEach(mark);
    // Links that a script adds later.
    addEventListener('click', ({ target }) => {
      const link = target instanceof Element && target.closest(free);
      if (link) mark(link);
    }, true);
  }

  let adsStarted = false;
  let adsFailed = false;
  const places = new Set();
  function startAds() {
    if (adsStarted) return;
    adsStarted = true;
    googleAsks = askFirst;
    keepLinksFree();
    window.adsbygoogle = window.adsbygoogle || [];
    if (refused) window.adsbygoogle.requestNonPersonalizedAds = 1;
    // An ad blocker stops this script. Then no place for an ad may stay empty.
    load(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${PUBLISHER_ID}`, () => {
      adsFailed = true;
      answered();
      places.forEach((place) => { place.hidden = true; });
    });
    if (!googleAsks) return;
    const fc = window.googlefc = window.googlefc || {};
    fc.callbackQueue = fc.callbackQueue || [];
    fc.callbackQueue.push({
      CONSENT_MODE_DATA_READY: () => {
        answered();
        const { analyticsStoragePurposeConsentStatus: status } = fc.getGoogleConsentModeValues();
        const { GRANTED, NOT_APPLICABLE } = fc.ConsentModePurposeStatusEnum;
        if (status === GRANTED || (status === NOT_APPLICABLE && !refused)) loadAnalytics();
      },
    });
  }

  // Fills one place, once. Says whether an ad was asked for.
  function showAd(place) {
    const slot = place.dataset.adSlot ?? '';
    if (!live || navigator.webdriver || !(ads || adsLater) || !/^\d+$/.test(slot) || adsFailed) return false;
    if (places.has(place)) return true;
    // data-ad-ask="false" is for a moment when Google's question must not come up. Then the first ad there has to wait for another place.
    if (askFirst && !adsStarted && place.dataset.adAsk === 'false') return false;
    place.hidden = false;
    // The page's own styles can leave a place out, for example in a small window.
    if (!place.getClientRects().length) { place.hidden = true; return false; }
    places.add(place);
    startAds();
    const [width, height] = (place.dataset.adSize || '300x250').split('x').map(Number);
    const ad = document.createElement('ins');
    ad.className = 'adsbygoogle';
    ad.style.cssText = `display:inline-block;width:${width}px;height:${height}px;text-decoration:none`;
    ad.dataset.adClient = PUBLISHER_ID;
    ad.dataset.adSlot = slot;
    const label = document.createElement('div');
    label.textContent = 'Advertisements';
    place.replaceChildren(label, ad);
    new MutationObserver(() => { place.hidden = ad.dataset.adStatus === 'unfilled'; }).observe(ad, { attributes: true, attributeFilter: ['data-ad-status'] });
    // Some ad blockers answer with an empty script. In Europe, Google's question may take as long as it needs.
    if (!googleAsks) setTimeout(() => { if (!ad.dataset.adsbygoogleStatus) place.hidden = true; }, 8000);
    try { window.adsbygoogle.push({}); } catch { place.hidden = true; }
    return true;
  }
  window.o0lpAd = showAd;

  // Settles when no question about privacy is open. What else wants to ask something, such as the tour, waits for it.
  let answered;
  window.o0lpAnswered = new Promise((settle) => { answered = settle; });

  function start() {
    const all = (state) => ({ analytics_storage: state, ad_storage: state, ad_user_data: state, ad_personalization: state });
    gtag('consent', 'default', all(refused ? 'denied' : 'granted'));
    gtag('consent', 'default', { ...all('denied'), region: CONSENT_REGIONS, wait_for_update: 500 });

    if (ads) {
      startAds();
      const fill = () => document.querySelectorAll('[data-ad-slot]:not(ins)').forEach(showAd);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
      else fill();
    }

    if (!googleAsks && !refused && (choice === 'granted' || !askFirst)) {
      // Clarity follows this call too, and would then set cookies. Outside Europe it changes nothing for Google.
      if (choice === 'granted' && !clarity) gtag('consent', 'update', { analytics_storage: 'granted' });
      loadAnalytics();
      if (clarity) loadClarity();
    }
  }

  function forgetAnalytics() {
    for (const name of document.cookie.split('; ').map((cookie) => cookie.split('=')[0]).filter((name) => /^(_ga|_clck$|_clsk$)/.test(name))) {
      document.cookie = `${name}=; path=/; max-age=0`;
      document.cookie = `${name}=; path=/; max-age=0; domain=${domain}`;
    }
  }

  function ask() {
    const open = document.querySelector('.shared-privacy');
    if (open) { open.querySelector('button').focus(); return; }
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = new URL('site.css', script.src).href;
    document.head.append(styles);

    const box = document.createElement('section');
    box.className = 'shared-privacy';
    box.dataset.testid = 'privacy-message';
    box.setAttribute('aria-label', 'Privacy choices');
    const text = document.createElement('p');
    // Outside Europe this answer is also about ads. In Europe, Google asks about those itself.
    const uses = ['May this site use Google Analytics cookies to count visits'];
    if (clarity) uses.push('Microsoft Clarity to record how pages are used');
    if ((ads || adsLater) && !askFirst) uses.push('what you visited before to choose ads');
    text.textContent = `${uses.length > 2 ? `${uses[0]}, ${uses[1]}, and ${uses[2]}` : uses.join(', and ')}? It works the same either way. `;
    const more = document.createElement('a');
    more.href = 'https://o0lp.com/privacy';
    more.textContent = 'Privacy policy';
    more.dataset.testid = 'privacy-message-policy';
    text.append(more);
    const answer = (label, value) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.dataset.testid = `privacy-${value}`;
      button.addEventListener('click', () => {
        saveChoice(value);
        if (value === 'denied') forgetAnalytics();
        // A fresh page is the only sure way to stop scripts that already run.
        if (value !== choice) location.reload();
        else box.remove();
      });
      return button;
    };
    const buttons = document.createElement('div');
    buttons.append(answer('No, thanks', 'denied'), answer('Allow', 'granted'));
    box.append(text, buttons);
    styles.addEventListener('load', () => document.body.append(box), { once: true });
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-privacy-choices]')) return;
    if (googleAsks) window.googlefc?.callbackQueue?.push(() => window.googlefc.showRevocationMessage());
    else ask();
  });

  // Automated browsers are not an audience. Counting them, or showing them ads, breaks Google's rules on invalid traffic.
  if (live && !navigator.webdriver) start();
  // data-ask="later" is for a site where nothing may cover the page. There, Analytics stays off in Europe until a visitor turns it on.
  if (script.dataset.ask !== 'later' && askFirst && !googleAsks && !choice && !navigator.globalPrivacyControl) ask();
  // Google asks only on our own domains, and never an automated browser. An answer to our own question loads the page again.
  else if (!(live && !navigator.webdriver && ads && askFirst)) answered();
})();
