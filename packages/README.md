# Guides of the package sites

The sites of Softly, Fetchly and Waitr have a home page of their own in `sites/<name>/`, and guides that come from the package's repository. `packages/<name>/` holds a copy of those guides as they were in the release that the site describes. The build turns them into pages, so don't edit the copies: change the text in the package's repository.

After a release:

1. Change `ref` in `packages.json` to the new tag. A new guide also needs an entry in `docs` there, with a title and description for search engines.
2. Run `npm run guides`, which copies the files again. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
3. Check that the home page in `sites/<name>/index.html` is still true. Run the example in its "Install and use" section with the new version. The build fills in `{{version}}` there from `ref`.
4. Run `npm run build`, which fails on a broken link.

Every code block gets a Copy button, except an output (`<pre data-output>`). Add `data-copy` to an output that visitors should be able to copy.

`guides.mjs` writes the pages. `docs.css` has their layout, and each site's `style.css` sets the colors and type.
