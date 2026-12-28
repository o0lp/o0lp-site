# Backlog

Work on o0lp.com and its subdomains that is planned or unfinished. Being on the list is no promise: the owner picks what is built.
Items follow the [backlog standard](backlog-standard.md). Work on a project itself is in the backlog of its own repository.

## Waiting for a person

- [x] **Show the Construction Estimator downloads (construction-estimator).** Done on 2026-12-27 for version 0.1.0: all four download links give a file that matches its checksum. Do the same for every later release.
- [x] **Sites that don't need the code of the apps (fetchly-app, construction-estimator).** Done on 2026-12-28, after the source of both went private: every download of Fetchly App 0.2.1 and Construction Estimator 0.1.1 comes from a release of this repository, works without signing in to GitHub and matches its checksum. No page says how to start an app from its source, and the CI page of Fetchly App installs the runner from a download.
- [ ] **Publish the next version of a desktop app (fetchly-app, bidcarver).** `publish-downloads.yml` can't read a private repository, and GitHub doesn't build private apps for free. Acceptance criteria: the owner can publish a version with a few taps or one command; every file is checked against `SHA256SUMS.txt` before it is public; a published file is never replaced; it costs nothing; `docs/downloads.md` has the steps, and the old workflow is changed or removed.
- [ ] **Trailers on soon.o0lp.com (soon).** They go up when the owner says that they are ready to be public. Acceptance criteria: the owner approved each trailer; it is listed in `sites/soon/trailers.js`; it plays on a phone and a computer.

- [ ] **Show the download of the TDEE Calculator app (tdee-calculator).** Waits until the app is in the App Store. Acceptance criteria: `app.html` links to it and shows pictures of the released version; the guide has pictures for the steps that need one; no page still says “not in the App Store yet”; the link was tried on an iPhone and a Mac.
- [ ] **Sell licenses for the two desktop apps (fetchly-app, bidcarver).** Larger companies pay, and everyone else uses every feature for free. Waits for the owner, who confirms the price and opens the shop. Acceptance criteria: each app's license page shows the confirmed price, the terms of sale, the refund policy and a way to buy that works. Steps: [Selling licenses](keeping-in-step.md#selling-licenses).

- [x] **Turn on the contact form (home).** Done on 2026-12-27: the owner got a message sent on the live site, a test checks that an answer goes to the visitor's address, and the tests of the live site passed.

- [x] **A choice for people who want to buy an app (home).** Asked for by the owner on 2026-12-27. Checked that day with the tests: the form has “I’d like to buy an app”, asks who the buyer is, keeps the offer off GitHub, and the mail's subject says what it is.

- [x] **Product pages with video demos for the desktop apps (fetchly-app, construction-estimator).** Asked for by the owner on 2026-12-28. Done that day: the owner approved both pages, all eight demos play on the live sites in Chrome on a computer and in Safari on a simulated iPhone, and the owner played one on an iPhone.

## Ads and search

- [ ] **Turn on AdSense (Shared).** Built: the publisher ID, `ads.txt`, and the question to visitors in Europe, as described in [google.md](google.md#adsense). Still needed: the owner keeps Auto ads off and asks Google to approve o0lp.com. Acceptance criteria: AdSense shows the site as ready; Google's message asks a visitor in Europe first; sites with `"ads": false` load no ad script.
- [ ] **One ad on each page with ads (Shared).** Asked for by the owner on 2026-12-27: ads must not annoy anyone or block what a page says. It waits for Google's approval and an ad unit from AdSense. Acceptance criteria: each ad follows [Where ads may be](google.md#where-ads-may-be); nothing moves when it loads, on a phone and a computer; a page looks right when no ad comes.
- [ ] **Articles or guides for o0lp.com (home).** AdSense and search both need more than a list of projects. Acceptance criteria: the owner picks the subjects; each article has its own title, description and place in the sitemap; the home page links to them.
- [ ] **An icon and a readable name in Google's results (Shared).** Asked for by the owner on 2026-12-28, after Google showed a blank globe and the address twice. Built: each start page links a PNG icon and names its site. Acceptance criteria: the tests of the live sites pass; Google's results show the icon and the name of each site that it lists.

## Upkeep

- [ ] **Themes for the TDEE Calculator (tdee-calculator).** Asked for by the owner on 2026-12-28. Built: 48 themes, all free. Acceptance criteria: the choice stays on every page and never leaves the browser; text can be read in each theme, which a test checks; the usual look is unchanged and can come back; printing stays black on white; the owner has seen them.
- [ ] **Reports that are easy to fix (home).** Asked for by the owner on 2026-12-28. Built. The contact form asks for what went wrong, the steps, how often and the device, which it fills in, and shows an example. Acceptance criteria: a report arrives as one message with headings; the longest one fits; a site can hand over what it knows, and Analytics never gets that; the owner got one from the live site.
- [ ] **Watch every live site through the day (Automation).** Asked for by the owner on 2026-12-27, first for the forecast of Many Skies after a slow weather service, and a day later for all sites. Built: `live-sites.yml` and a timer that starts it, because GitHub's schedule started none of the runs of the first seven hours. A run that failed on purpose on 2026-12-28 sent the owner an email. Waits for the owner to add `LIVE_CHECKS_TOKEN`. Acceptance criteria: the timer starts a run at least every hour for a day, and they pass.
- [x] **Copyright notice on every site (Shared).** Asked for by the owner on 2026-12-27. Done that day: every page of every site here shows “© 2026 o0lp” at the bottom, a test checks each site, and the legal page says what the notice covers.
- [ ] **The name Bidcarver (bidcarver, home).** Decided by the owner on 2026-12-28; Construction Estimator was the name before. The site, its address, the download names, the tile and the legal and privacy pages have it, and wait for the release of 0.2.0, the first version with that name. Acceptance criteria: bidcarver.o0lp.com answers with a certificate; every address of construction-estimator.o0lp.com leads to the same page there, and the downloads of 0.1.1 still work; demo videos and pictures show the new name; the owner has looked for the name in the trademark register.
- [ ] **Bidcarver 0.2.0 with Excel files (bidcarver).** The pages and four guide pictures are ready and wait for the release. Acceptance criteria: they go live with the downloads of 0.2.0, not before; the demo videos and the pictures in `img/<theme>/` are made again, because their button says “Import Excel or CSV”; `img/guide/menu-reports.webp` is taken again, because the menu got more entries after it was made; What's new has the release date.
- [ ] **Price lists and shared projects in Bidcarver (bidcarver).** The guide pages say “From version 0.2.0”. Acceptance criteria: with the release that has them, not before, `index.html` no longer says that two people can't edit one project, and names price lists, warnings about old quotes and combining; What's new lists them, and says that older versions can't open a project that the new one saved; pictures that show the tabs are taken again, because there is a tab more.
- [ ] **Bid PDF in Bidcarver (bidcarver).** The guide pages say “From version 0.2.0”. Acceptance criteria: with the release that has it, not before, the start page says “Takeoff, estimate and bid PDF in one app”, shows a finished bid, and names notes on plans, attachments, logo, license, insurance and room to sign; What’s new lists them; the demo ends with the bid; the example and tile texts agree.
- [ ] **Change orders and invoices in Bidcarver (bidcarver).** The guide pages say “From version 0.2.0”. Acceptance criteria: with the release that has them, not before, the start page and What’s new name change orders, invoices and starting from a past job; `img/guide/menu-file.webp` is taken again, because the menu has an entry more.
- [ ] **Crews and prices from inputs in Bidcarver (bidcarver).** The guide pages say “From version 0.2.0”. Acceptance criteria: with the release that has them, not before, `index.html` and What's new name them, and `img/guide/home.webp` shows the fourth example; they also name the bill of materials and prices for each item, and `img/guide/bid.webp` is taken again, because the Bid screen has a part for prices; they name comparing a job with its estimate and the products list for QuickBooks Online, and `img/guide/menu-reports.webp` is taken again.
- [ ] **Two guide pictures without the copyright notice (fetchly-app, bidcarver).** The next release of each app shows it beside the version. Acceptance criteria: once each is released, `img/guide/help.webp` of Fetchly App and `img/guide/home.webp` of Bidcarver are taken again and show it.
- [x] **Forwarding addresses without code (Scripts).** Asked for by the owner on 2026-12-27. Done that day: www.o0lp.com and manyskies.o0lp.com forward with a `_redirects` file, and the suites on the live sites found that both answer 301 and keep the path and the query.
- [ ] **Move the framework's site to Cloudflare (automation-framework).** GitHub Pages has a soft limit of 100 GB a month. Wait until Google Analytics shows about 75,000 visitors a month there. Acceptance criteria: every page and old link still works at the same address.

- [ ] **Update the package sites by themselves after a release (Scripts).** Today somebody runs `npm run guides` by hand. Acceptance criteria: a release of Softly, Fetchly or Waitr opens a pull request here with the new version and guides; nothing is published without a merge.
- [ ] **Use `CoverageEvidence` in the test suites (Automation).** It replaces the classes of our own in `automation/`. It waits for [Softly.Automation 0.6.0](https://github.com/o0lp/automation-framework/blob/main/docs/BACKLOG.md). Acceptance criteria: those classes are gone; a page or control without a passing test still fails the run.

## Suggested order

1. **Ads:** AdSense, because it needs time to be approved, and then the ad itself.
2. **Downloads:** each app's site as soon as its release is out.
3. **Articles,** to give visitors and search engines a reason to come.
4. **Upkeep:** `CoverageEvidence` after its release, then the package sites.
5. **Trailers and licenses,** whenever the owner is ready.
