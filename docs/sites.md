# Add or change a site

1. Make `sites/<name>/site.json`:

   ```json
   { "host": "example.o0lp.com", "name": "Example", "ads": true, "themeColor": "#ffffff", "legal": "example", "disclaimer": "One or two sentences." }
   ```

   `disclaimer` appears above the links at the bottom of every page. Say what this project can't promise. `legal` is the part of `sites/home/legal.html` about it, so add that part too. TDEE Fit has no `disclaimer` here, because its pages already have one at the bottom.

   Set `ads` to `false` if the site has little content yet. `fullScreenAds` lists its guides and articles, such as `["/guide"]`, which may show a [full-screen ad](google.md#where-ads-may-be) now and then. A site with only `host` and `redirect` sends every visitor to another address.
2. Add `index.html`, `404.html`, `icon.svg` and `social.png` (1200 × 630, shown when somebody shares a link). Then run `node scripts/icons.mjs`, which draws `icon-192.png` from `icon.svg`. Browsers and Google use that one, because [Google shows no SVG icons](https://developers.google.com/search/docs/appearance/favicon-in-search). Run it again when an icon changes.
3. If the main site should list it, add the project to `sites/home/projects.json` and a picture for it to `sites/home/build.mjs`. The tile links to the new site as soon as its folder is named after the project's `id`.
4. Add the site to the table in [keeping-in-step.md](keeping-in-step.md), and the rule about the website to the `AGENTS.md` of its project.

4. Give it a [tour for first-time visitors](tour.md), unless it is one short page.
5. Give its buttons, fields and folded parts a test in `automation/`. See [its README](../automation/README.md). Pages, addresses and links are tested without any change there.

Everything in the folder is published except `site.json`, `tour.json`, `build.mjs`, `worker.js` and `logo.svg`.

A site with themes also has a `logo.svg`: the drawing of `icon.svg` with the custom properties of the page as its colors, such as `var(--ink)`. The build puts it beside the name on every page, in place of the picture there, so the logo follows the theme. When the drawing changes, change both files.

## Pages

A page is a complete HTML document with its own `<title>`, description and one `<h1>`. The build replaces these comments:

| Comment | Becomes |
|---|---|
| `<!-- shared:head -->` | Canonical address, sharing tags, icon, the site’s `name` for Google on the start page, analytics, privacy choices, and ads if the site has them. Put it in `<head>`, after the title and description. |
| `<!-- shared:head ads=off -->` | The same, without ads on this page. |
| `<!-- shared:support -->` | Links to GitHub Sponsors and Buy Me a Coffee. Style `.shared-support`. |
| `<!-- shared:footer -->` | The disclaimer of the site, the copyright notice, links to o0lp.com, the contact form with this site chosen, the legal page and the privacy policy, and the button for privacy choices. Style `.shared-footer`, `.shared-disclaimer` and `.shared-copyright`. The year in the notice is the one of first publication, so it doesn’t change every January. |

`guides/index.html` is served at `/guides`, and `guides/first.html` at `/guides/first`. The build writes `robots.txt`, `sitemap.xml`, `pages.json` and the key for [Bing](google.md#being-found-by-google-bing-and-ai-assistants), the response headers and the Cloudflare configuration.

The build stops when a page lacks one of these, when a title or description is missing, repeated or too long, when a link inside the site is broken, or when a page has inline scripts. The rules are in `scripts/check.mjs`. The build also stops when a link, button, field, form, section, menu, header or footer has no `data-testid`, or when two elements on a page share one. It names each `h1` `page-title`, and each `nav` after its `aria-label`, unless the page chose a name.

When all scripts of a page have run and its fonts are in place, `<html>` gets `data-ready="true"`. Tests wait for that. A module script that never finishes keeps the page from being ready.

The tests also open every page at two widths, check it with axe, and make sure that it loads nothing from other sites by itself.

## Large files

A file over 25 MiB can't be part of a site. `downloads` in `site.json` gives it an address under `/download/` that forwards to a GitHub release. See [downloads.md](downloads.md).

## Demo videos

`<!-- demo:name label="…" -->` becomes a video with chapters. See [demo-videos.md](demo-videos.md).

## Pages made from other files

Add `sites/<name>/build.mjs` for that. It runs before the shared pieces are filled in:

```js
export default async function build({ source, out, root, site, sites, config }) {
  // Write finished .html pages, with the comments above in them, into `out`.
}
```

The guides of Softly, Fetchly and Waitr are made this way, with a dropdown for the programming language when a package has more than one. See [packages/README.md](../packages/README.md).

## Code that runs on the server

Add `sites/<name>/worker.js` for that. It answers addresses under `/api/`, and everything else stays a static file. `worker` in `site.json` is added to its Cloudflare configuration, and `secrets` names the environment variables that the deployment passes on. `npm run dev` runs the same code with stand-ins for Cloudflare's services, which are in `scripts/serve.mjs`. o0lp.com has one for the contact form, and TDEE Fit one for its [optional accounts](accounts.md). Code that more than one site could use is in `server/`. The build puts it beside the workers, so a `worker.js` imports it as `./server/<file>.js`.

## Contact form

Every site uses the form at `https://o0lp.com/contact`. `?about=<project>` chooses a project from `sites/home/projects.json`, and `&kind=bug`, `idea`, `question`, `buy` or `other` the kind of message. `buy` is for somebody who wants to buy a whole app or project from the owner. A project with a public `code` address there also offers GitHub issues, except for `buy`. Never give one to a private project.

`bug` has a box for each thing that a fix needs: what went wrong, the steps, how often, and the device, which is filled in. They arrive as one message with headings. A site or app can add what it knows with `#details=<text>` (URL-encoded, 350 characters at most), such as its version. The visitor sees that text and can change it. Never put a name, an address or an account in it.

## A site in another repository

Load `https://o0lp.com/shared/site.js` with `defer` and `data-ads="true"`, `"false"` or [`"later"`](google.md#a-place-for-an-ad), and add `<button type="button" data-privacy-choices>Privacy choices</button>` the notice `© 2026 o0lp`, and links to `https://o0lp.com/privacy` and `https://o0lp.com/contact?about=<project>`. The site must be on a subdomain of o0lp.com or on one of the other domains in `shared/site.js`. Add `data-ignore="sandbox token"` to leave query parameters out of the address that Analytics gets, and `data-ask="later"` on a site where no question may cover the page. Then Analytics stays off in Europe until a visitor turns it on with “Privacy choices”.
