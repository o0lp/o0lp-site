# Downloads of the desktop apps

People download Fetchly App and Construction Estimator from our own addresses, such as `https://fetchlystudio.com/download/Fetchly-windows-x64.zip`. The files are 42 to 50 MB, and a static site on Cloudflare allows [25 MiB per file](https://developers.cloudflare.com/workers/platform/limits/). So each address forwards to a release on GitHub, which has [no limit on downloads](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) and costs nothing. Checked on 2026-12-28.

`downloads` in the app's `site.json` says where the files are:

```json
"downloads": { "repository": "o0lp/o0lp-site", "tag": "fetchly-app-0.2.1", "files": ["Fetchly-windows-x64.zip"] }
```

The build turns it into a `_redirects` file, so no code runs. If the files move one day, such as to Cloudflare R2, only this changes. R2 is free up to 10 GB, but [sends a bill beyond that](https://developers.cloudflare.com/r2/pricing/).

## Publish a new version

1. The app's own repository has a release with the files and `SHA256SUMS.txt`.
2. The owner starts **Publish downloads** under [Actions](https://github.com/o0lp/o0lp-site/actions/workflows/publish-downloads.yml), and chooses the app and the version. It checks every file against `SHA256SUMS.txt` and makes a release here, named after the app and the version. It never replaces one.
3. Set `release` and `downloads` in `sites/<app>/site.json` (for Fetchly App, `sites/fetchly-studio`), and add the version to `whats-new.html`. For Fetchly App, move the old `Fetchly.Cli` package to `older`, because builds of other people ask for it by its version: `"older": { "fetchly-app-0.2.1": ["Fetchly.Cli.0.2.1.nupkg"] }`.
4. The build writes `release` to `/version.json` on that site. Copies of the app that people already have read it and show a bar with the new version, so set it only when the downloads are there.
5. After the merge, the live suite checks that every download is there.

The workflow can only read a public repository. The files of an app with private source have to be added here in another way, such as `gh release create fetchly-app-0.3.0 <files> --repo o0lp/o0lp-site --latest=false` on the computer that built them.
