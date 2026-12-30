# Guides of the package sites

The sites of Softly, Fetchly and Waitr have a home page of their own in `sites/<name>/`, and guides, which the build makes from two places:

| Folder | What it holds | Where to change it |
|---|---|---|
| `packages/guides/<name>/` | Step-by-step guides, such as “How to check a whole API response” | Here |
| `packages/<name>/` | A copy of the reference in the package's repository, from the release that the site describes | In that repository. Don't edit the copy. |

`packages.json` has the version, the languages and the menu of each package. `guides.mjs` writes the pages. `docs.css` has their layout, and each site's `style.css` sets the colors and type.

Every code block gets a Copy button, except an output (`<pre data-output>`). Add `data-copy` to an output that visitors should be able to copy.

## Write a step-by-step guide

1. Write `packages/guides/<name>/<guide>.md`, with a title and a description at the top as in the others. Use short steps, and end with what often goes wrong. The file name becomes its address, `/docs/<guide>`, so never rename or remove one.
2. Put its code in `packages/guides/<name>/examples/<language>/`, in a test that passes, between the comments `guide:<example>` and `guide:end`. The build refuses code in the text, because nobody would run it.
3. Show it with a line `<!-- example:<example> -->`. For what a failing test prints, use `<!-- output:<output> -->`, and let a test write that with `Output`.
4. Add the guide to the `menu` in `packages.json`.
5. Run `npm run examples -- --update`, which runs all examples and writes the outputs. Look at what changed.
6. Run `npm run build`, which fails on a missing example, one that no guide shows, and a broken link.

**Examples use the practice site.** An example that needs an API or a page uses [Testers Playground](https://testersplayground.com/), our own site for trying out tests, so that readers can run it as it is. Its address and the header that keeps the data of each run apart are in `guides/shared/<language>/`, and each such guide shows that file with `<!-- example:practice -->`. Never write to the site without that header. If the site lacks something, add it [there](https://github.com/o0lp/practice-automation) first. An example that needs neither works in memory. `PRACTICE_URL` runs the examples against another copy of the site. `npm run examples -- waitr csharp` runs only a part. The browser examples need Chrome. `CHROMIUM_PATH` chooses another browser, and `CHROMEWEBDRIVER` the folder of its driver.

## Languages

The dropdown “Code in” appears when a package has more than one language in `packages.json`. The reader's choice counts for all code, outputs and texts of that site and stays in the browser. `?lang=python` in a link chooses one.

The languages are `csharp`, `python`, `typescript` and `java`. **A language goes into `packages.json` when its package can be installed, and not before.** To add one:

1. Make `examples/<language>/` with a test for each example that the other languages have, under the same names. The text of a guide is shared, so an example has to do the same steps in every language.
2. Add the command that runs them to `COMMANDS` in `guides/run-examples.mjs`, and what it needs to the job “Guide examples” in `.github/workflows/ci.yml`.
3. Put text that is true for one language only between `<!-- only:python -->` and `<!-- end -->`, each on its own line. Read every guide for names of methods and types in the text, because they differ.
4. Add the language to `languages`, run the examples and build. The build names every example and output that is still missing.
5. Update the home page: its install commands, examples, description and structured data.

In the reference, write the same code in each language directly below each other. The page shows them as one, and marks code that exists in one language only.

## Keep the languages in sync

A change to an example, a guide or a package is a change in every language that the site shows:

- Change the example in all of them in the same pull request, and run them all.
- When a feature exists in one language only, say so in the text. Never leave an example out silently.
- If you can't change one of the languages, don't merge. Write down what is missing.

## After a release

1. Change `ref` in `packages.json` to the new tag. A new page in the package's `docs/` also needs an entry in `docs` there, with a title and description for search engines, and a place in the `menu`.
2. Run `npm run guides`, which copies the reference again. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
3. Run `npm run examples -- --update`. The examples use the new version by themselves. Read the outputs that changed, and the guides about what is new.
4. Check that the home page in `sites/<name>/index.html` is still true. Run the example in its "Install and use" section with the new version. The build fills in `{{version}}` there from `ref`.
5. If the release changes what a test prints, [film the demo again](../docs/demo-videos.md#film-the-packages).
6. Run `npm run build`, which fails on a broken link.
