# Google Analytics, AdSense and Search Console

The ids are in `config.json`. Everything they do on a page is in `shared/site.js`.

## Analytics

`G-E60BNN29BN` counts all sites in one property. To see one site, filter a report by **Hostname**.

## AdSense

The publisher ID is `adsensePublisherId` in `config.json`. With it, the build writes `ads.txt` at o0lp.com, adds the tag that proves the site is ours, and loads the ad script on sites with `"ads": true`. Without it, no site has ads. The rest is set in AdSense:

1. In [AdSense](https://www.google.com/adsense), add the site `o0lp.com`. Subdomains are [part of it](https://support.google.com/adsense/answer/12170421) and are not added separately. A site at a domain of its own, such as bidcarver.com, needs these four steps too, in the same account, and an `ads.txt` of its own. The build writes that, and `app-ads.txt`, for the sites in this repository that have ads. The practice site at testersplayground.com writes its own `ads.txt`.
2. Ask Google to review the site, once the build above is live. Google shows no ads until it approves the site.
3. In **Privacy & messaging**, publish the **European regulations** message for o0lp.com with a button to refuse, and turn on [consent mode for advertising and analytics](https://support.google.com/adsense/answer/16053245). Google [requires a certified consent tool](https://support.google.com/adsense/answer/13554116) for ads in the EEA, the UK and Switzerland, and this one is free. Without this step, visitors there are not counted on pages with ads.
4. Keep **Auto ads** off until Google approves the site. In AdSense, open **Ads**, click the pencil next to the site, turn off **Auto ads**, and apply it.
5. After the approval, turn on **Auto ads** with only two of [its formats](https://support.google.com/adsense/answer/9305577): **Side rail ads** and **Vignette ads**, which are the full-screen ones. Everything else stays off: ad intents, anchor ads, banner ads and Multiplex ads. Each domain has its own settings.
   - Set the [vignette ad frequency](https://support.google.com/adsense/answer/13956167) to 1 hour, the longest time there is. The default is 10 minutes.
   - Turn off **Allow additional triggers for vignette ads**. With [these](https://support.google.com/adsense/answer/16853623), an ad also opens when somebody comes back to the tab, goes back a page or pauses for 30 seconds.

Checked on 2026-12-29.

### Ads in apps

The phone apps get their ads from AdMob, which has the same publisher ID. The build also writes `app-ads.txt` at o0lp.com, which tells advertisers that those ads are ours. AdMob [looks for it](https://support.google.com/admob/answer/9363762) at the website in an app's store page and then at the main domain, so it covers every app with a subdomain.

### Where ads may be

An ad must never annoy a visitor or get in the way of what the page says. The owner chose the places on 2026-12-29:

- **At the edges, yes.** Side rails stand beside the page on wide screens. An ad can also go below the content of a page.
- **In the middle, never.** No ads between paragraphs, no links inside the text, and no bars across the screen.
- **Full screen, now and then, on detail pages only.** These are guides and articles. A start page, a calculator, a download page or a form never has one. A visitor can close it at once, and it comes at most once an hour.
- An ad stays away from buttons, downloads and forms, and has the label “Advertisements” if we place it. Both follow [Google’s placement rules](https://support.google.com/adsense/answer/1346295). The space for it is reserved, so that nothing moves when it loads.

`fullScreenAds` in `site.json` lists the detail pages of a site. A page there includes every page below it. On all other pages with ads, `shared/site.js` gives each link the [attribute](https://support.google.com/adsense/answer/17016693) that keeps it from opening a full-screen ad. Links to downloads have it everywhere. This works only while the additional triggers are off in AdSense, because those need no link.

If a side rail ever covers something, put `google-side-rail-overlap="false"` on [that element](https://support.google.com/adsense/answer/16531757).

A site in another repository gets no full-screen ads unless its own rules allow them and it sets `data-full-screen-ads="true"`.

### A place for an ad

`<aside data-ad-slot="1234567890" data-ad-size="300x250" hidden></aside>` is a place for one. The number is that of a display ad unit in AdSense, and isn't a secret. The page's own styles decide where it is. `shared/site.js` does the rest, on our sites and on those of other repositories:

- With `data-ads="true"`, each place is filled when the page loads. `o0lpAd(place)` does it for one that a script adds later, and says whether an ad was asked for.
- With `data-ads="later"`, nothing of Google's ads loads until the first `o0lpAd(place)`, and Google's message in Europe doesn't come before that either. This is for a page that nothing may cover at first, such as a game. With `data-ads-europe="false"` as well, visitors in Europe get no ads and no message, and Analytics keeps our own choice there.
- `data-ad-ask="false"` on a place keeps it from bringing up Google's message. In Europe, it stays empty until another place has started the ads.
- The label “Advertisements” is added. A place stays hidden without a number, in an automated browser, and where the styles leave it out. It hides again when Google has no ad or an ad blocker stops it.
- Google's ads need an open [Content-Security-Policy](https://support.google.com/adsense/answer/16283098), because their addresses change. A site with a strict one has to change it together with the number.

No page of this repository has a place yet, so with Auto ads off, no ads show here.

## Consent

- Visitors whose time zone is in Europe, or hidden, are asked before Analytics loads. Google's message asks on pages with ads, and our own message on other pages.
- A site with `data-ask="later"` doesn't ask. In Europe, its visitors are not counted unless they choose it.
- Google also gets a default of “denied” for those countries, so a visitor whose clock is set to another zone is still protected.
- Elsewhere, Analytics is on until the visitor turns it off or the browser sends Global Privacy Control.
- One answer covers a domain and all its subdomains, in the cookie `o0lp_privacy`. `shared/site.js` has the list of our domains. It does nothing at any other address, so add a new domain there first.
- Automated browsers are left out. Bot traffic on ads is invalid traffic to Google.

## Microsoft Clarity

[Clarity](https://clarity.microsoft.com) records how visitors use a page: where they tap, how far they scroll and where they leave. It is free. Only SportsCardle has it, by the owner's choice on 2026-12-30.

`data-clarity="the project's id"` on `shared/site.js` switches it on for a page. The id is in the project's address and isn't a secret. `shared/site.js` then takes care of this:

- It never loads in Europe, so nobody is asked about it there, and not for automated browsers, after a no, or with Global Privacy Control. Elsewhere, the question behind **Privacy choices** names it.
- It is told to use [no cookies and to share nothing with Microsoft's ads](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2). Clarity also follows what Google's script is told, so on these pages the answer isn't passed on to Google a second time. Its script is loaded without credentials, because the answer to it tries to set a cookie of its own.
- It waits until the address has no `#` part and none of the parameters in `data-ignore`, because it keeps the whole address.

A page that gets it needs more:

- `data-clarity-mask="true"` on `body`, and `data-clarity-unmask="true"` only on parts that say nothing about a person. Clarity doesn't hide an `aria-label`, so never put a name into one.
- `https://*.clarity.ms` in `script-src` and `connect-src`, if it has a strict Content-Security-Policy. Leave it out of `img-src`: that picture is for Microsoft's ads.
- A sentence on the page, and its part in `sites/home/privacy.html`. Microsoft [asks for both](https://learn.microsoft.com/en-us/clarity/setup-and-installation/privacy-disclosure).
- Visitors who aren't mostly children. Microsoft doesn't allow it on [sites aimed at people under 18](https://learn.microsoft.com/en-us/clarity/faq).

Checked on 2026-12-30.

## Search Console

Add a **Domain** property for `o0lp.com`, which covers the subdomains. Then submit `https://o0lp.com/sitemap.xml` and the `/sitemap.xml` of each subdomain. Every other domain, such as bidcarver.com, gets a property of its own. Then the owner imports that property into [Bing Webmaster Tools](https://www.bing.com/webmasters), under **My Sites**. Do both for every new domain.

### Being found by Google, Bing and AI assistants

Google says that [its AI answers need nothing beyond normal search work](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): pages that can be read and are worth reading. It uses no `llms.txt` and no special markup, so the sites have none. Selling “AEO” or “GEO” is selling the same work. Checked on 2026-12-30.

- **Nothing is blocked.** `robots.txt` lets every crawler in, also those of [ChatGPT](https://developers.openai.com/api/docs/bots), Claude and Perplexity. Cloudflare can block them on [pages with ads](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/) without a change here. Its setting is **Security > Settings > AI Crawler and Agent access policies**, for each domain.
- **The sitemap says when a page changed.** `scripts/changes.mjs` compares each page with the one online, by its title, description and `<main>`. `/pages.json` on each site holds what it compares. A page without a known date gets none.
- **Bing hears about changed pages** after each deployment, through [IndexNow](https://www.indexnow.org/documentation), which is free. `indexNowKey` in `config.json` is public on purpose. Google doesn't take part in it.
- **Sites of other repositories do the same.** Each of them dates its own sitemap and has `/pages.json` and the key. They can't all send the message themselves, because Cloudflare publishes some of them. So `scripts/announce-others.mjs` compares their `/pages.json` with what it told before, twice an hour, in the job **Tell Bing what changed** of the workflow **Live sites**. The list is `publishedElsewhere` in `config.json`. Add a new site of another repository there. A site that can't be read, or a message that is refused, is tried again the next time.
- **Articles answer one real question**, with an example that adds up, and link to the guide. Never make pages in bulk or for a search term alone, because Google treats that as spam. Say which prices are made up, and give a source and date for a rate.

### The icon and the name in the results

Google shows an icon and a name above each result. It takes the icon from `<link rel="icon">` on the start page, which [can't be an SVG](https://developers.google.com/search/docs/appearance/favicon-in-search), and the name from the [`WebSite` data](https://developers.google.com/search/docs/appearance/site-names) there. The build adds both, with `name` from `site.json`. Checked on 2026-12-28.

A change takes Google days to weeks. To ask for it sooner, put the address of the start page into **URL Inspection** and choose **Request indexing**. Google decides in the end, and may show the address instead of a name that is too general.
