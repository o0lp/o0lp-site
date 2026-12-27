# Google Analytics, AdSense and Search Console

The ids are in `config.json`. Everything they do on a page is in `shared/site.js`.

## Analytics

`G-E60BNN29BN` counts all sites in one property. To see one site, filter a report by **Hostname**.

## AdSense

Ads are off until `adsensePublisherId` in `config.json` has a value. To turn them on:

1. Deploy the sites first. Google reviews a live site with real content.
2. In [AdSense](https://www.google.com/adsense), add the site `o0lp.com`. Subdomains are [part of it](https://support.google.com/adsense/answer/12170421) and are not added separately.
3. Put the publisher ID, which looks like `ca-pub-0000000000000000`, in `config.json` and merge. The build then writes `ads.txt` at o0lp.com, adds the tag that proves the site is yours, and loads the ad script on sites with `"ads": true`.
4. In **Privacy & messaging**, publish the **European regulations** message for o0lp.com with a button to refuse, and turn on [consent mode for advertising and analytics](https://support.google.com/adsense/answer/16053245). Google [requires a certified consent tool](https://support.google.com/adsense/answer/13554116) for ads in the EEA, the UK and Switzerland, and this one is free. Without this step, visitors there are not counted on pages with ads.
5. In **Ads > By site**, turn on **Auto ads** for o0lp.com. Google then places the ads. Exclude practice-automation.o0lp.com/practice there as well.

## Consent

- Visitors whose time zone is in Europe, or hidden, are asked before Analytics loads. Google's message asks on pages with ads, and our own message on other pages.
- Google also gets a default of “denied” for those countries, so a visitor whose clock is set to another zone is still protected.
- Elsewhere, Analytics is on until the visitor turns it off or the browser sends Global Privacy Control.
- One answer covers all subdomains, in the cookie `o0lp_privacy`.
- Automated browsers are left out. Bot traffic on ads is invalid traffic to Google.

## Search Console

Add a **Domain** property for `o0lp.com`, which covers the subdomains. Then submit `https://o0lp.com/sitemap.xml` and the `/sitemap.xml` of each subdomain.
