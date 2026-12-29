# Backlog

Work on o0lp.com and its subdomains that is planned or unfinished. Being on the list is no promise: the owner picks what is built.
Items follow the [backlog standard](backlog-standard.md). Work on a project itself is in the backlog of its own repository.

## Waiting for a person

- [x] **Show the Construction Estimator downloads (construction-estimator).** Done on 2026-12-27 for version 0.1.0: all four download links give a file that matches its checksum. Do the same for every later release.
- [x] **Sites that don't need the code of the apps (fetchly-app, construction-estimator).** Done on 2026-12-28, after the source of both went private: every download of Fetchly App 0.2.1 and Construction Estimator 0.1.1 comes from a release of this repository, works without signing in to GitHub and matches its checksum. No page says how to start an app from its source, and the CI page of Fetchly App installs the runner from a download.
- [ ] **Publish the next version of a desktop app (fetchly-app, bidcarver).** Built on 2026-12-29: `node scripts/publish-downloads.mjs <app> <version>` copies a release from the private repository, on a computer where `gh` is signed in as the owner. The old workflow couldn't read a private repository and is gone. GitHub still builds the files, which takes a part of the free minutes or costs less than a dollar. Checked in tests: a file that is missing, not listed or changed stops it. Acceptance criteria still open: Bidcarver 0.2.0 was published with it, and a second run for the same version is refused.
- [ ] **Trailers on soon.o0lp.com (soon).** They go up when the owner says that they are ready to be public. Acceptance criteria: the owner approved each trailer; it is listed in `sites/soon/trailers.js`; it plays on a phone and a computer.

- [ ] **Show the download of the TDEE Fit app (tdee-fit).** Waits until the app is in the App Store. Acceptance criteria: `app.html` links to it and shows pictures of the released version; the guide has pictures for the steps that need one; no page still says “not in the App Store yet”; the link was tried on an iPhone and a Mac.
- [ ] **Sell licenses for the two desktop apps (fetchly-app, bidcarver).** Larger companies pay, and everyone else uses every feature for free. Waits for the owner, who confirms the price and opens the shop. Acceptance criteria: each app's license page shows the confirmed price, the terms of sale, the refund policy and a way to buy that works. Steps: [Selling licenses](keeping-in-step.md#selling-licenses).

- [x] **Turn on the contact form (home).** Done on 2026-12-27: the owner got a message sent on the live site, a test checks that an answer goes to the visitor's address, and the tests of the live site passed.

- [x] **A choice for people who want to buy an app (home).** Asked for by the owner on 2026-12-27. Checked that day with the tests: the form has “I’d like to buy an app”, asks who the buyer is, keeps the offer off GitHub, and the mail's subject says what it is.

- [x] **Product pages with video demos for the desktop apps (fetchly-app, construction-estimator).** Asked for by the owner on 2026-12-28. Done that day: the owner approved both pages, all eight demos play on the live sites in Chrome on a computer and in Safari on a simulated iPhone, and the owner played one on an iPhone.

- [ ] **Fetchly App at fetchlystudio.com (fetchly-app).** Asked for by the owner on 2026-12-29: a dedicated website. Built, with a page of all features. Acceptance criteria: the owner approved the features page; fetchlystudio.com opens with every page; www.fetchlystudio.com and each page of fetchly-app.o0lp.com forward to it; the tests of the live sites pass; Search Console and AdSense have the domain.
- [ ] **TDEE Fit at tdeefit.com (tdee-fit).** Asked for by the owner on 2026-12-29: the new name of the TDEE Calculator, on a domain of its own. Built. Waits for the owner to add tdeefit.com to the deploy token. Acceptance criteria: tdeefit.com opens with every page; www.tdeefit.com and each page of tdee-calculator.o0lp.com forward to it; the tests of the live sites pass; Search Console and AdSense have the domain.

## Ads and search

- [ ] **Turn on AdSense (Shared).** Built: the publisher ID, `ads.txt`, and the question to visitors in Europe, as described in [google.md](google.md#adsense). Still needed: the owner keeps Auto ads off and asks Google to approve o0lp.com. Acceptance criteria: AdSense shows the site as ready; Google's message asks a visitor in Europe first; sites with `"ads": false` load no ad script.
- [ ] **One ad on each page with ads (Shared).** Asked for by the owner on 2026-12-27: ads must not annoy anyone or block what a page says. It waits for Google's approval and an ad unit from AdSense. Acceptance criteria: each ad follows [Where ads may be](google.md#where-ads-may-be); nothing moves when it loads, on a phone and a computer; a page looks right when no ad comes.
- [ ] **Articles or guides for o0lp.com (home).** AdSense and search both need more than a list of projects. Acceptance criteria: the owner picks the subjects; each article has its own title, description and place in the sitemap; the home page links to them.
- [ ] **An icon and a readable name in Google's results (Shared).** Asked for by the owner on 2026-12-28, after Google showed a blank globe and the address twice. Built: each start page links a PNG icon and names its site. Acceptance criteria: the tests of the live sites pass; Google's results show the icon and the name of each site that it lists.

## Upkeep

- [ ] **SportsCardle at sportscardle.com (sportscardle).** Asked for by the owner on 2026-12-28, who bought the domain. Built: the tile, the forwarding from sports-cardle.o0lp.com, and counting visits there. The game answers there since 2026-12-29. Acceptance criteria: the tile opens sportscardle.com; sports-cardle.o0lp.com answers 301 to it; Privacy choices works there; the live checks pass.
- [x] **Themes for TDEE Fit (tdee-fit).** Done on 2026-12-28: 48 themes, all free. Tests show that the choice stays on every page and in the browser, that every theme can be read, that the usual look comes back and that printing is black on white. The owner saw them.
- [ ] **Reports that are easy to fix (home).** Asked for by the owner on 2026-12-28. Built. The contact form asks for what went wrong, the steps, how often and the device, which it fills in, and shows an example. Acceptance criteria: a report arrives as one message with headings; the longest one fits; a site can hand over what it knows, and Analytics never gets that; the owner got one from the live site.
- [ ] **Watch every live site through the day (Automation).** Asked for by the owner on 2026-12-27, first for the forecast of Many Skies after a slow weather service, and a day later for all sites. Built: `live-sites.yml` and a timer that starts it, because GitHub's schedule started none of the runs of the first seven hours. A run that failed on purpose on 2026-12-28 sent the owner an email. Waits for the owner to add `LIVE_CHECKS_TOKEN`. Acceptance criteria: the timer starts a run at least every hour for a day, and they pass.
- [x] **Copyright notice on every site (Shared).** Asked for by the owner on 2026-12-27. Done that day: every page of every site here shows “© 2026 o0lp” at the bottom, a test checks each site, and the legal page says what the notice covers.
- [ ] **The name Bidcarver (bidcarver, home).** Decided by the owner on 2026-12-28; Construction Estimator was the name before. The site, its address, the download names, the tile and the legal and privacy pages have it, and wait for the release of 0.2.0, the first version with that name. The owner chose bidcarver.com as its address on 2026-12-29. Acceptance criteria: bidcarver.com answers with a certificate; www.bidcarver.com, bidcarver.o0lp.com and every address of construction-estimator.o0lp.com lead to the same page there, and the downloads of 0.1.1 still work; AdSense lists bidcarver.com, its European message is published there, and Search Console has its sitemap; demo videos and pictures show the new name; the trademark register was searched, which the owner did on 2026-12-28 without finding a problem.
- [ ] **Bidcarver 0.2.0 (bidcarver).** Everything on the site is ready since 2026-12-29 and waits for the release: the start page and What's new name what the version has, the demos were filmed again, and the first ends with the bid. Pictures of the estimate in all themes, the start page, the menus, the Bid screen, notes, updates, a workbook, a proposal, a bid, a change order and an invoice were made again. Acceptance criteria: the site goes live with the downloads of 0.2.0, not before; What's new has the release date; the live suite finds every download.
- [ ] **A guide picture without the copyright notice (fetchly-app).** The next release shows it beside the version. Acceptance criteria: once it is released, `img/guide/help.webp` of Fetchly App is taken again and shows it. The one of Bidcarver was, on 2026-12-29.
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
