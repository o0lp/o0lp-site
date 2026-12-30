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

**Examples use the practice site.** An example that needs an API or a page uses [Testers Playground](https://testersplayground.com/), our own site for trying out tests, so that readers can run it as it is. Its address and the header that keeps the data of each run apart are in `guides/shared/<language>/`, and each such guide shows that file with `<!-- example:practice -->`. Never write to the site without that header. If the site lacks something, add it [there](https://github.com/o0lp/practice-automation) first. An example that needs neither works in memory. `PRACTICE_URL` runs the examples against another copy of the site. `npm run examples -- waitr csharp` runs only a part. Behind a proxy, the TypeScript ones need `NODE_USE_ENV_PROXY=1`. The browser examples need Chrome. `CHROMIUM_PATH` chooses another browser, and `CHROMEWEBDRIVER` the folder of its driver.

## Languages

The dropdown “Code in” appears when a package has more than one language in `packages.json`. The reader's choice counts for all code, outputs and texts of that site and stays in the browser. `?lang=python` in a link chooses one.

The languages are `csharp`, `python`, `typescript` and `java`. **A language goes into `packages.json` when its package can be installed, and not before.** The examples and texts of all four are here and tested already, so that this is a small step. To turn one on for a package:

1. Install it from its registry: in `shared/python/requirements.txt`, `package.json` in `guides/`, or `shared/java/pom.xml`. When the last package of a language is out, delete its `unreleased.sh` and that step in `.github/workflows/ci.yml`.
2. Add the language to `languages`, and its version and page to `releases`, in `packages.json`, run the examples and build.
3. Update the home page: its install commands, examples, description and structured data. The section `languages` there has a part for each language besides C#.

**What differs in the text:**

- A few words: ``[[`WithQuery` // `query` // `query` // `query`]]``, always in the order C#, Python, TypeScript, Java. Never in a title, description or heading.
- A paragraph, a table or an example that some languages don't have: between `<!-- only:python,java -->` and `<!-- end -->`, each on its own line. Not inside a numbered list, because that starts counting again.
- Names of methods, types and test frameworks nearly always differ. Read the page once in each language.

To see all of them, add the languages to `packages.json` for a moment and run `npm run dev`. A test builds the guides in all languages, and fails when an example, an output or a word is missing.

| Language | Where its examples run | What they need |
|---|---|---|
| Python | pytest, in `examples/python` | `pip install -r packages/guides/shared/python/requirements.txt` |
| TypeScript | Vitest, in `examples/typescript` | `npm ci --prefix packages/guides` |
| Java | Maven and JUnit, in `examples/java` | `packages/guides/shared/java/unreleased.sh`, and Java 17 or later |

Tests in the folders `tests` and `shop` fail on purpose, for the reports in the guides. **A fifth language** needs `examples/<language>/` with the same names, its line in `COMMANDS` in `guides/run-examples.mjs` and in `LANGUAGES` in `guides.mjs`, its words in every `[[…]]`, and its rule in `docs.css`.

In the reference, write the same code in each language directly below each other. The page shows them as one, and marks code that exists in one language only.

## Keep the languages in sync

A change to an example, a guide or a package is a change in every language that the site shows:

- Change the example in all of them in the same pull request, and run them all.
- When a feature exists in one language only, say so in the text. Never leave an example out silently.
- If you can't change one of the languages, don't merge. Write down what is missing.

## After a release

1. Change `ref` in `packages.json` to the new tag. A new page in the package's `docs/` also needs an entry in `docs` there, with a title and description for search engines, and a place in the `menu`.
2. Run `npm run guides`, which copies the reference again. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
3. A release for Python, TypeScript or Java changes its version in `releases`, and in `guides/shared/python/requirements.txt`, `guides/package.json` or `guides/shared/java/pom.xml`.
4. Run `npm run examples -- --update`. The examples use the new version by themselves. Read the outputs that changed, and the guides about what is new.
5. Check that the home page in `sites/<name>/index.html` is still true. Run the example in its "Install and use" section with the new version. The build fills in `{{version}}` there from `ref`.
6. If the release changes what a test prints, [film the demo again](../docs/demo-videos.md#film-the-packages).
7. Run `npm run build`, which fails on a broken link.
