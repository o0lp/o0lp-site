# o0lp-site

[o0lp.com](https://o0lp.com) and the sites on its subdomains. Each folder in `sites/` is one site: plain HTML, CSS and JavaScript with its own design. A small build adds what they share, which is search and sharing tags, a sitemap, analytics, ads, privacy choices, and the links to [sponsor](https://github.com/sponsors/o0lp) or [buy a coffee](https://buymeacoffee.com/greggismonb).

[Practice Automation](https://github.com/o0lp/practice-automation) has its own repository, because it also runs an API.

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

## Read more

- [Add or change a site](docs/sites.md)
- [Guides of the package sites](packages/README.md)
- [Deployment and domains](docs/deployment.md)
- [Google Analytics, AdSense and Search Console](docs/google.md)
- [Keep the sites in step with the projects](docs/keeping-in-step.md)
- [Backlog](docs/backlog.md)

The code is under the [MIT license](LICENSE). The fonts are under the SIL Open Font License, with a copy beside them in each site's `fonts` folder.
