# Keep the sites in step with the projects

A site describes a project that lives in another repository. When the project changes, its site has to change too. The `AGENTS.md` of each project says so and links here.

## When a site needs a change

Look at the site when a change to a project:

- makes something on the site wrong: a feature, a limit, a command, an example, a version, a requirement, a price or a license
- can do something new that could cost people money, data or health, because its disclaimer in `sites/home/legal.html` may need it
- adds or removes something that a visitor would choose the project for
- changes how the project looks, if the site shows pictures of it
- renames or moves something that the site links to, such as a file, a heading or a download
- is a release

Fixes, refactoring, tests and dependency updates rarely need one.

## How

1. Search this repository for the project's name and for what changed. Look at its site, at its tile in `sites/home/projects.json`, and at the sites of projects that use it.
2. Change what is wrong. Update `title`, the description and `social.png` too if they no longer fit. Take new pictures instead of editing old ones.
3. Open a pull request here and one in the project, and link the two. Never link to a private repository from here.
4. Merge the project first. Merging here publishes, and a site must not promise what people can't get yet. For something that people install, that means after its release.

If you can't open a pull request here, write in the project's pull request exactly what the site needs. If the site needs nothing, say that there.

## Help guides

Some apps link to a step-by-step guide on their site. The rule for these is the same in every project:

- In every pull request of the app, review the guide pages for what changed. Say in the description which pages were reviewed and what changed, or that nothing had to.
- Update the steps and the pictures when a label, step, limit or feature changed. A new feature gets its own steps, and a link to them in the app.
- Never rename or remove an address or an `id` that an app links to. Copies that people already installed keep using it.
- A new guide page goes live before the release that links to it. This is the exception to merging the project first. If the page describes something that the current release doesn't have, say from which version it works.

| App | Guide | Addresses the app opens | Pictures |
|---|---|---|---|
| fetchly-app | `sites/fetchly-studio/guide.html` and `guide/` | `HelpTopics.cs` there, and `tests/fetchly-studio.spec.js` here | Made by `GuidePictures` in its desktop tests. Its `CONTRIBUTING.md` says how. |
| bidcarver | `sites/bidcarver/guide/` | `HelpTopics.cs` there, and `tests/bidcarver.spec.js` here | The larger ones are made by `SitePictures` in its desktop tests. Its `CONTRIBUTING.md` says how. |

## Where each project is described

Every project also has a tile in `sites/home/projects.json`.

| Project | Site | What to update |
|---|---|---|
| softly, fetchly, waitr | `sites/<name>` | After each release, follow [packages/README.md](../packages/README.md). The reference is copied from the release. The step-by-step guides in `packages/guides/` and the home page are written here. The guides show each example in every language that the package has, so a change in one language is a change in all of them. |
| automation-framework | In its own repository | Merging there publishes its `docs/` and `website/`, the guides included. Only the tile is here. |
| practice-automation | In its own repository | Merging there publishes it, at testersplayground.com. Its name is Testers Playground. It answers practice-automation.o0lp.com too, because people have that address in their tests, so never forward it here. `sites/www-testersplayground-com` only forwards the `www` address. Here are its tile, its part of `sites/home/legal.html`, and what it stores in `sites/home/privacy.html`. It names the glossary and the languages of the course. The guides of Softly, Fetchly and Waitr use its API and its page `/practice/dynamic-loading`, so run `npm run examples` here after a change to those. The start pages of the packages and of Softly.Automation say what it has. |
| fetchly-app | `sites/fetchly-studio` | The site is at fetchlystudio.com. `sites/fetchly-app` only forwards its old address, which has to stay, because version 0.2.1 opens it. The guide, `faq.html`, whose answers say what the released version does, `features.html` with its number of check types and its limits, `pricing.html` (made by `website/pricing.mjs` there, so change it there), features on the start page, import limits, commands, pictures of the app, [demo videos](demo-videos.md), license and downloads. Released apps read `/version.json` and open `/download`, so keep both. After a release, follow [downloads.md](downloads.md) and add the version to `whats-new.html`. The app links to `/whats-new` and `/license`. `license-text.html` is a copy of its `LICENSE.md`. Don't link to its repository, which is going to be private. `license.html` has the limits for free use. Released apps link to it, so keep its address. |
| TDEE Fit, in the repository tdee-calculator | `sites/tdee-fit` | `calculator.js` is a copy of `public/calculator.js` there. After a change to the formula, copy it, then check the pages that explain it and their sources in `references.html`. Don't link to its repository, which is going to be private. `themes.css` and `themes.js` are made from the list of themes there, so change a theme there. The site is at tdeefit.com. `sites/tdee-calculator` only forwards its old address, which has to stay. The list and pictures of the badges (`badge-list.js`, `badges/`) are made there from `app/achievements/website.yml`. With each new part of the site, ask whether new badges make sense, and give them the next `set`. `server/sign-in.js` and `server/accounts.js` are the same files as in Many Skies, and SportsCardle has the first one: change them together. The app writes the same saved text as `account.js`, see [Accounts](accounts.md). |
| The TDEE app, in `app/` of tdee-calculator | `app.html` and `app-help.html` in `sites/tdee-fit` | Features, limits, prices of themes and steps. `app-help.html` has the same texts as the guide inside the app. They are written there and brought here by a script, between the marks in that page, so don’t change them by hand. People link to the ids, so never rename one. `tests/tdee-fit.spec.js` has the list. The pictures in `img/app` are of the app, so take them again when those pages change. The dashboard lists every feature, with what is free, Plus and Pro: add a new one there. When it is in the App Store, put the download in `app.html` and `dashboard.html` (`app-soon` in `build.mjs`) and change “not in the App Store yet” in `app-help.html`, `index.html`, and `sites/home/privacy.html`. |
| bidcarver | `sites/bidcarver` | `pricing.html` is made by `website/pricing.mjs` of Fetchly App, so change it there. What the app can and can’t do yet, its themes, pictures and [demo videos](demo-videos.md) of it. The step-by-step pages in `guide/`: the app links to them, so never rename or remove one. `markup-vs-margin.html` and `labor-cost-per-hour.html` end with what the app does, and the second has federal tax rates to check each January. Released apps read `/version.json` and open `/download` and `/whats-new`, so keep these. After a release, follow [downloads.md](downloads.md) and add the version to `whats-new.html`. `license-text.html` is a copy of its `LICENSE.md`. Don't link to its repository, which is going to be private. `license.html` has the limits for free use. Released apps link to it, so keep its address. |
| many-skies | In its own repository | Merging there publishes it, at manyskiesweather.com. It answers many-skies.o0lp.com too and brings visitors over with what they saved, so never forward that address here. `sites/manyskies` only forwards the address without the hyphen. Here are its tile, its part of `sites/home/legal.html`, and what it stores and which services it uses in `sites/home/privacy.html`. Its repository is private, so don't link to it. |
| sportscardle | In its own repository | Merging there publishes it, at sportscardle.com. It answers sportscardle.o0lp.com too and brings players over with their cards, so never forward that address here. `sites/sports-cardle` only forwards the address with a hyphen. Here are its tile, its part of `sites/home/legal.html`, and what it stores and sends in `sites/home/privacy.html`, with its recordings by Microsoft Clarity. Its repository is private, so don't link to it. |
| game-starter-kit | `sites/game-starter-kit` | What is in the kit. Its repository is private, so don't link to it or copy its text. |
| The unannounced game | `sites/soon` | Only what the owner asks for. A change to the game is never a reason to change the site. |

When you add a site, add it here and to `sites/home/projects.json`, which also puts it in the contact form, and add the rule to the `AGENTS.md` of its project. The project also gets a [backlog](backlog-standard.md).

## Selling licenses

The `/license` pages of fetchly-app and bidcarver say that licenses are not on sale yet. The page `/pricing` says what Pro will have and that buying it is coming soon. For Fetchly App it also has the prices, and `/terms` and `/refunds` are online, because the seller reviews the website before sales can start. The owner decided both on 2026-12-29. Another app gets prices only when the owner says so. Two values in each `site.json` switch the rest on. Set them only when the owner says so, because selling needs their legal steps first.

- `licenseEmail`: an address at o0lp.com that works. It replaces the link to public GitHub issues.
- `licenseSales`: `{ "price": "$300 a year", "checkout": "https://..." }` with the confirmed price and the seller's checkout address. It shows the price and the button, and needs `licenseEmail`.

Before switching sales on, bring `/terms` and `/refunds` to the text that the owner's lawyer approved, take out their note that nothing is on sale yet, and turn on the question in both apps (`LicenseSales.AreOpen`).
