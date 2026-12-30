# Agent instructions

This public repository holds o0lp.com, the sites on its subdomains, bidcarver.com, fetchlystudio.com and tdeefit.com. `CLAUDE.md` and `.github/copilot-instructions.md` point here.

## Rules

- Each folder in `sites/` is one site. Read [docs/sites.md](docs/sites.md) before you add or change one.
- Every site has its own look. Share behavior through `shared/` and `scripts/`, not styles.
- Never publish anything about the unannounced game beyond what `sites/soon` already says: no name, genre, picture or repository, also not in file names, commits, pull requests or image metadata.
- Never link to a private repository.
- Say only what is true of a project today. Check its repository before you describe it.
- When a project changes, its site changes too. Follow [docs/keeping-in-step.md](docs/keeping-in-step.md), and keep its table complete.
- Keep analytics, recordings and ads in `shared/site.js`. Europe must be asked first, and automated browsers must never be counted or see ads. `tests/privacy.spec.js` checks both.
- Ads must never annoy visitors or block what a page says. They go at the edges, never in the middle of a page, and only guides and articles may show a full-screen one now and then. Follow [Where ads may be](docs/google.md#where-ads-may-be).
- An account is always optional, no page asks for one, the top right [says who is signed in](docs/accounts.md#the-top-right-says-who-is-signed-in), and it never holds anything about food, body or training. Read [docs/accounts.md](docs/accounts.md) before you change `server/` or `account.js` of TDEE Fit.
- A first visit to a start page offers a short tour, once: the owner's wish on 2026-12-30. When you change a start page, check its `tour.json`, and give a new site one. Follow [docs/tour.md](docs/tour.md). `shared/tour.js` and `tour.css` have copies in other repositories.
- Set `"ads": false` for a site without real content. AdSense doesn't allow ads on it.
- Feedback goes through the one form at o0lp.com/contact. Never publish the owner's email address or put it in a file, and never send the form from a test. An offer to buy must never be filtered: the owner's choice on 2026-12-30. So a message that reads like an ad is only marked in its subject, never dropped or held back. See [docs/sites.md](docs/sites.md#contact-form).
- The step-by-step guides of Softly, Fetchly and Waitr are in `packages/guides/`. Their code is run and is the same in every language that the site offers: change an example in all of them at once, run `npm run examples`, and never write code into the text. A language is offered only when its package can be installed. Never rename or remove a guide. Read [packages/README.md](packages/README.md) first.
- Demo videos show the released app and follow [docs/demo-videos.md](docs/demo-videos.md). Film them again when what they show changes.
- A change to what a site collects needs a change to `sites/home/privacy.html`. What is stored and who gets it is in [privacy/privacy.json](privacy/README.md), with the sentence of the policy that tells people. First ask whether new data can be left out. `npm test` fails when a table, column, outside address or library isn't in the list, and deleting an account has to empty every table.
- Every project has a disclaimer that fits its risk, in its `site.json` and in `sites/home/legal.html`. Update both when a project can do something new that could cost people money, data or health. Released apps link to the ids in `legal.html`, so never rename or remove one. Change the date at the top of a legal or privacy page with its text.
- Every link, button, field and section needs a `data-testid`, also when a script makes it. The build and the tests check this.
- `automation/` tests every page, address and control, and CI fails when one has no passing test. When you add a button, field or folded part, add its test there. Read [automation/README.md](automation/README.md) first. Never lower or work around that check.
- The sites must stay free to run, however many people visit. Pages are static files, and code runs only where a page can't work without it. Read [docs/costs.md](docs/costs.md) before you add code, a service or a large file.
- `dist/` is generated. Don't edit it.
- The CI job names are required by the branch rules. Don't rename them.
- Never run `npm run deploy` unless you were asked to. A merge to `main` deploys.

## Help guide of TDEE Fit

Every feature has step-by-step instructions at https://tdeefit.com/help (`sites/tdee-fit/help.html`), and the calculator links to them. In every pull request that touches that site, review the guide for what you changed. Update the steps and pictures when a label, step, limit or feature changed, and add a section and a help link for a new feature. Never rename or remove a guide address or section id, because people link to it. Say in the pull request which parts of the guide you reviewed and what changed, or that nothing had to. Take its pictures again with `node scripts/tdee-help-pictures.mjs` after a build.

## Backlog

Planned work is in [docs/BACKLOG.md](docs/BACKLOG.md), in the format of the [backlog standard](docs/backlog-standard.md).

- When asked what to do next, use its suggested order. A direct request from the owner comes first.
- When asked for new work, look for it there first. If an item covers it, tell the owner which one. If not, add it with acceptance criteria before you build it.
- Update the item in the same pull request. Tick it only when its acceptance criteria were checked, not when the code is written. Add follow-up work that you find but don't do.

## Before finishing

```shell
npm ci
npm run build
npm test
npm run deploy:check
```

Also run `npm run examples` when you change anything in `packages/`, and the suites in `automation/` when you change a page, a script or how the sites are served.

For every pull request, check the README, `docs/` and this file against your change, fix what is stale, and summarize that in the description.
