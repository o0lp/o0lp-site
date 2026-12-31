# Downloads of the desktop apps

People download Fetchly App and Bidcarver from our own addresses, such as `https://fetchlystudio.com/download/Fetchly-windows-x64.zip`. The files are 42 to 50 MB, and a static site on Cloudflare allows [25 MiB per file](https://developers.cloudflare.com/workers/platform/limits/). So each address forwards to a release on GitHub, which has [no limit on downloads](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) and costs nothing. Checked on 2026-12-28.

`downloads` in the app's `site.json` says where the files are:

```json
"downloads": { "repository": "o0lp/o0lp-site", "tag": "fetchly-app-0.2.1", "files": ["Fetchly-windows-x64.zip"] }
```

The build turns it into a `_redirects` file, so no code runs. If the files move one day, such as to Cloudflare R2, only this changes. R2 is free up to 10 GB, but [sends a bill beyond that](https://developers.cloudflare.com/r2/pricing/).

## Publish a new version

1. The app's own repository has a release with the files and `SHA256SUMS.txt`. The owner publishes it there, and GitHub builds the files.
2. On a computer where [gh](https://cli.github.com) is signed in as the owner, run `node scripts/publish-downloads.mjs bidcarver 0.2.1`, with the app and the version. It checks every file against `SHA256SUMS.txt` and makes a release here, named after the app and the version. It never replaces one. A workflow can't do this, because it can't read the private repository of an app.
3. Set `release` and `downloads` in `sites/<app>/site.json` (for Fetchly App, `sites/fetchly-studio`), and add the version to `whats-new.html`. For Fetchly App, move the old `Fetchly.Cli` package to `older`, because builds of other people ask for it by its version: `"older": { "fetchly-app-0.2.1": ["Fetchly.Cli.0.2.1.nupkg"] }`. Leave its `runner` at 0.2.1 until Pro keys are sold: newer versions of the command line need one on a build server.
4. The build writes `release` to `/version.json` on that site. Copies of the app that people already have read it and show a bar with the new version, so set it only when the downloads are there.
5. After the merge, the live suite checks that every download is there.
6. Bidcarver is also in the [Microsoft Store](https://apps.microsoft.com/detail/9NZ34H8FN2P9) since 2026-12-31, and the Windows button leads there. The Store gets its own package from the same release and reviews it, so it can be some days behind. The zip file stays, because people without the Store and older copies of the app need it.
