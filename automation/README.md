# Smoke and regression suites

These suites test every site in `sites/` with [Softly.Automation](https://github.com/o0lp/automation-framework), and fail when a part of a site has no test.

| Suite | What it holds | What must be covered |
| --- | --- | --- |
| Smoke | Every site answers, every page opens without script errors, and the main journeys work | Every page, and the start address of every site |
| Regression | Everything in smoke, and more | Every page, address and control |
| Live | The few things that must work at any time on every published site, also on those from other repositories | Nothing is measured |

`Regression/Http` holds the tests without a browser, which use [Fetchly](https://fetchly.o0lp.com): addresses, redirects, headers, files, links and what search engines read. The only API is the address behind the contact form. `Regression/Ui` holds the browser tests.

## Run them

You need the .NET 10 SDK and PowerShell. Start the sites from the root of the repository with `npm ci` and `npm run dev`. Then, in this folder:

```shell
dotnet build
pwsh Suites/bin/Debug/net10.0/playwright.ps1 install chromium
dotnet run --project Runner -- smoke
dotnet run --project Runner -- regression
LIVE=true dotnet run --project Runner -- live
```

| Variable | What it does |
| --- | --- |
| `LIVE=true` | Tests the published sites instead. The checkout must match what is deployed. |
| `PORT` | The port of the sites on this computer. The default is 4173. |
| `CHROMIUM_PATH` | Uses a browser you already have. |
| `RESULTS_DIRECTORY` | Writes the results somewhere else. The default is `results/<suite>`. |

The runner exits with 0 when every test passed and nothing is missing, 1 when a test failed or something has no test, and 2 when it could not start. A failed test runs once more. If it passes then, the report lists it as flaky.

The results hold `summary.md`, `coverage.md`, `junit.xml`, and a Playwright trace for each browser test that failed.

To test one site while you work on it, run `dotnet test Suites --filter Name~waitr`. That doesn’t check coverage, and it leaves out tests that don’t have the site in their name.

## The checks through the day

The [Live sites](../.github/workflows/live-sites.yml) workflow runs the live suite twice an hour. It fails after three failures in a row, two minutes apart, and GitHub then emails the owner. A timer of o0lp.com starts it, as [Checks of the live sites](../docs/deployment.md#checks-of-the-live-sites) explains.

- A new site or project joins the check that it is up by itself. Give it a test in `Live/LiveSites.cs` when it does more than show pages.
- Keep each test quick. It may not save, send or finish anything, and may ask code with a daily limit only a few times. See [Costs and limits](../docs/costs.md).
- Test what a visitor came for, not wording or looks. A false alarm teaches people to ignore the next one.
- While a merge is being published, the check waits for up to 25 minutes, so that it doesn’t look for what isn’t online yet. It doesn’t run on pull requests. To try a change to these tests, start the workflow by hand on your branch.
- A site from another repository that moves can still cause a false alarm, until its new address is in `projects.json` here.

## What coverage means

| What | Where the list comes from | Covered when a passing test |
| --- | --- | --- |
| Pages | Each site’s `sitemap.xml`, and its 404 page | opened it and found its heading, its controls and no script errors |
| Addresses | The same pages, and the files that every site has | got the expected status over HTTP |
| Controls | The buttons, fields and folded parts on each page, also hidden ones | used it |

It shows that something was tested, not that the test is good. Links are not counted: a test follows each one that leads to an o0lp site. Links to other sites are not checked. The browser is Chromium only.

## Add a test

- A new site or page is tested without any change here. A new control needs a test, which goes in `Regression/Ui`.
- A browser test inherits `BrowserTest`, and any other test inherits `SiteTest`. Tests run at the same time, so they may not share anything.
- Open a page with `OpenAsync`. It waits until the page is ready. After that, wait for what you expect to see, and never for a fixed time.
- Copy text with `CopyAsync`. All tests share one clipboard, so they take turns.
- Never send the contact form for real. `ContactTests` answers in place of the server.
- The tests are public. Say nothing about the unannounced game that its page doesn’t say.

`npm run dev` answers like Cloudflare does: one address for each page, redirects for the others, and the same headers. Check a change to that with `npx wrangler dev -c dist/workers/<site>.json`, which runs Cloudflare’s own server.
