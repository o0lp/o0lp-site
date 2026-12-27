# Deployment and domains

Each site is its own [Cloudflare Worker](https://developers.cloudflare.com/workers/static-assets/) with static files, named `o0lp-<folder>`. When something lands on `main`, CI tests it, deploys every site, checks that each address answers and runs the [smoke and regression suites](../automation/README.md) on the live sites. To test the live sites without a deployment, run the CI workflow by hand on a branch that has no changes to the sites. Static files are free to serve. Only the redirect from www.o0lp.com runs code, which counts toward the free 100,000 requests a day.

## Set it up once

Without these two secrets, the Deploy job skips itself and shows a warning.

1. In Cloudflare, open [**Account API tokens**](https://dash.cloudflare.com/?to=/:account/api-tokens) and make a token with **Edit Cloudflare Workers**, for this account and the zone o0lp.com. The token that practice-automation uses works too, if you still have it.
2. Copy the account ID from [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
3. Add both in this repository under [**Settings > Secrets and variables > Actions**](https://github.com/o0lp/o0lp-site/settings/secrets/actions), as `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Run the [**CI** workflow](https://github.com/o0lp/o0lp-site/actions/workflows/ci.yml) on `main`.

## Domains

`host` in `site.json` is the address. The deployment makes its DNS record and certificate, so don't add them by hand. If a record with that name already exists, for example from an earlier host, that one site fails to deploy and the others go ahead. Delete the old record under [**DNS > Records**](https://dash.cloudflare.com/?to=/:account/o0lp.com/dns/records) and run the **CI** workflow again. Mail (MX) records and other names are not affected.

If you delete or rename a site's folder, its old Worker stays online. Delete it in the Cloudflare dashboard.
