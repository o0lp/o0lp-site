# Backlog

Work on o0lp.com and its subdomains that is planned or unfinished. Being on the list is no promise: the owner picks what is built.
Items follow the [backlog standard](backlog-standard.md). Work on a project itself is in the backlog of its own repository.

## Waiting for a person

- [ ] **Show the Fetchly App downloads (fetchly-app).** Until version 0.2.0 is released, the site explains how to start the app from source. Still needed: the release, which the owner publishes. Acceptance criteria: `"release": "0.2.0"` is set in `sites/fetchly-app/site.json`; every download link on the live site gives a file. Do the same for every later release.
- [ ] **Show the Construction Estimator downloads (construction-estimator).** The same for version 0.1.0. Acceptance criteria: `"release": "0.1.0"` is set in `sites/construction-estimator/site.json`; every download link on the live site gives a file. Do the same for every later release.
- [ ] **Trailers on soon.o0lp.com (soon).** They go up when the owner says that they are ready to be public. Acceptance criteria: the owner approved each trailer; it is listed in `sites/soon/trailers.js`; it plays on a phone and a computer.

- [ ] **Sell licenses for the two desktop apps (fetchly-app, construction-estimator).** Larger companies pay, and everyone else uses every feature for free. Waits for the owner, who confirms the price and opens the shop. Acceptance criteria: each app's license page shows the confirmed price, the terms of sale, the refund policy and a way to buy that works. Steps: [Selling licenses](keeping-in-step.md#selling-licenses).

- [ ] **Turn on the contact form (home).** The form is built, and every site links to it. Still needed: the owner turns on Email Routing and adds the `CONTACT_EMAIL` secret, as described in [deployment.md](deployment.md#the-contact-form). Acceptance criteria: a message sent on the live site arrives in the owner's mailbox; answering it goes to the visitor; the tests of the live site pass.

## Ads and search

- [ ] **Turn on AdSense (Shared).** Acceptance criteria: the publisher ID is in `config.json`, as described in [google.md](google.md#adsense); `ads.txt` on o0lp.com shows it; visitors in Europe are asked first; sites with `"ads": false` show none.
- [ ] **Articles or guides for o0lp.com (home).** AdSense and search both need more than a list of projects. Acceptance criteria: the owner picks the subjects; each article has its own title, description and place in the sitemap; the home page links to them.

## Upkeep

- [ ] **Update the package sites by themselves after a release (Scripts).** Today somebody runs `npm run guides` by hand. Acceptance criteria: a release of Softly, Fetchly or Waitr opens a pull request here with the new version and guides; nothing is published without a merge.
- [ ] **Use `CoverageEvidence` in the test suites (Automation).** It replaces the classes of our own in `automation/`. It waits for [Softly.Automation 0.6.0](https://github.com/o0lp/automation-framework/blob/main/docs/BACKLOG.md). Acceptance criteria: those classes are gone; a page or control without a passing test still fails the run.

## Suggested order

1. **Ads:** AdSense, because it needs time to be approved.
2. **Downloads:** each app's site as soon as its release is out.
3. **Articles,** to give visitors and search engines a reason to come.
4. **Upkeep:** `CoverageEvidence` after its release, then the package sites.
5. **Trailers and licenses,** whenever the owner is ready.
