# o0lp-site

[o0lp.com](https://o0lp.com), the sites on its subdomains, [bidcarver.com](https://bidcarver.com), [fetchlystudio.com](https://fetchlystudio.com) and [tdeefit.com](https://tdeefit.com). Each folder in `sites/` is one site: plain HTML, CSS and JavaScript with its own design. A small build adds what they share, which is search and sharing tags, a sitemap, analytics, ads, privacy choices, a link to the contact form, and the links to [sponsor](https://github.com/sponsors/o0lp) or [buy a coffee](https://buymeacoffee.com/greggismonb).

[Testers Playground](https://github.com/o0lp/practice-automation) has its own repository, because it also runs an API. The only code that runs on a server here is behind the [contact form](docs/deployment.md#the-contact-form) and the [optional accounts of TDEE Fit](docs/accounts.md), and a timer that starts the [checks of the live sites](docs/deployment.md#checks-of-the-live-sites).

## Run it

You need Node.js 22.18 or later.

```shell
npm ci
npm run dev             # http://home.localhost:4173, http://<folder>.localhost:4173
npm run build           # writes dist/ and checks every page
npx playwright install chromium
npm test
npm run deploy:check    # checks the Cloudflare configuration without deploying
```

`npm test` is the quick check while you work. The [smoke and regression suites](automation/README.md) test all sites more thoroughly in C#, and fail when a page or a control has no test.

## Read more

- [Add or change a site](docs/sites.md)
- [Smoke and regression suites](automation/README.md)
- [Guides of the package sites](packages/README.md)
- [The tour for first-time visitors](docs/tour.md)
- [Deployment and domains](docs/deployment.md)
- [Downloads of the desktop apps](docs/downloads.md)
- [Demo videos of the apps and packages](docs/demo-videos.md)
- [The optional accounts of TDEE Fit](docs/accounts.md)
- [What is stored, and who gets it](privacy/README.md)
- [Costs and limits](docs/costs.md)
- [Google Analytics, AdSense and Search Console](docs/google.md)
- [Keep the sites in step with the projects](docs/keeping-in-step.md)
- [Backlog](docs/BACKLOG.md), and the [standard](docs/backlog-standard.md) that the backlog of every project follows

The code is under the [MIT license](LICENSE). The fonts are under the SIL Open Font License, with a copy beside them in each site's `fonts` folder.
