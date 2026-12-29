# Google Analytics, AdSense and Search Console

The ids are in `config.json`. Everything they do on a page is in `shared/site.js`.

## Analytics

`G-E60BNN29BN` counts all sites in one property. To see one site, filter a report by **Hostname**.

## AdSense

The publisher ID is `adsensePublisherId` in `config.json`. With it, the build writes `ads.txt` at o0lp.com, adds the tag that proves the site is ours, and loads the ad script on sites with `"ads": true`. Without it, no site has ads. The rest is set in AdSense:

1. In [AdSense](https://www.google.com/adsense), add the site `o0lp.com`. Subdomains are [part of it](https://support.google.com/adsense/answer/12170421) and are not added separately. A site at a domain of its own, such as bidcarver.com, needs these four steps too, in the same account, and an `ads.txt` of its own. The build writes that, and `app-ads.txt`, for the sites in this repository that have ads.
2. Ask Google to review the site, once the build above is live. Google shows no ads until it approves the site.
3. In **Privacy & messaging**, publish the **European regulations** message for o0lp.com with a button to refuse, and turn on [consent mode for advertising and analytics](https://support.google.com/adsense/answer/16053245). Google [requires a certified consent tool](https://support.google.com/adsense/answer/13554116) for ads in the EEA, the UK and Switzerland, and this one is free. Without this step, visitors there are not counted on pages with ads.
4. Keep **Auto ads** off for o0lp.com. In AdSense, open **Ads**, click the pencil next to o0lp.com, turn off **Auto ads**, and apply it. With it on, Google [chooses the places itself](https://support.google.com/adsense/answer/9305577), including full-screen ads, bars that stick to the screen and links inside the text.

### Ads in apps

The phone apps get their ads from AdMob, which has the same publisher ID. The build also writes `app-ads.txt` at o0lp.com, which tells advertisers that those ads are ours. AdMob [looks for it](https://support.google.com/admob/answer/9363762) at the website in an app's store page and then at the main domain, so it covers every app with a subdomain.

### Where ads may be

An ad must never annoy a visitor or get in the way of what the page says:

- No ads that cover the page, stick to the screen, open by themselves or sit inside the text.
- An ad goes below the content of a page. Its space is reserved, so that nothing moves when it loads.
- An ad stays away from buttons, downloads and forms, and has the label “Advertisements”. Both follow [Google’s placement rules](https://support.google.com/adsense/answer/1346295).

No page has a place for an ad yet, so with Auto ads off, no ads show.

## Consent

- Visitors whose time zone is in Europe, or hidden, are asked before Analytics loads. Google's message asks on pages with ads, and our own message on other pages.
- A site with `data-ask="later"` doesn't ask. In Europe, its visitors are not counted unless they choose it.
- Google also gets a default of “denied” for those countries, so a visitor whose clock is set to another zone is still protected.
- Elsewhere, Analytics is on until the visitor turns it off or the browser sends Global Privacy Control.
- One answer covers a domain and all its subdomains, in the cookie `o0lp_privacy`. `shared/site.js` has the list of our domains. It does nothing at any other address, so add a new domain there first.
- Automated browsers are left out. Bot traffic on ads is invalid traffic to Google.

## Search Console

Add a **Domain** property for `o0lp.com`, which covers the subdomains. Then submit `https://o0lp.com/sitemap.xml` and the `/sitemap.xml` of each subdomain. Every other domain, such as bidcarver.com, gets a property of its own.

### The icon and the name in the results

Google shows an icon and a name above each result. It takes the icon from `<link rel="icon">` on the start page, which [can't be an SVG](https://developers.google.com/search/docs/appearance/favicon-in-search), and the name from the [`WebSite` data](https://developers.google.com/search/docs/appearance/site-names) there. The build adds both, with `name` from `site.json`. Checked on 2026-12-28.

A change takes Google days to weeks. To ask for it sooner, put the address of the start page into **URL Inspection** and choose **Request indexing**. Google decides in the end, and may show the address instead of a name that is too general.
