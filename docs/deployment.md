# Deployment and domains

Each site is its own [Cloudflare Worker](https://developers.cloudflare.com/workers/static-assets/) with static files, named `o0lp-<folder>`. When something lands on `main`, CI tests it, deploys every site, tells Bing which pages changed, checks that each address answers and runs the [smoke and regression suites](../automation/README.md) on the live sites. To test the live sites without a deployment, run the CI workflow by hand on a branch that has no changes to the sites. Static files and the forwarding addresses are free to serve. Only the contact form and a timer run code, which counts toward the free 100,000 requests a day. See [Costs and limits](costs.md).

## Set it up once

Without these two secrets, the Deploy job skips itself and shows a warning.

1. In Cloudflare, open [**Account API tokens**](https://dash.cloudflare.com/?to=/:account/api-tokens) and make a token with **Edit Cloudflare Workers**, for this account and all of its zones. The token that practice-automation uses works too, if you still have it.
2. Copy the account ID from [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
3. Add both in this repository under [**Settings > Secrets and variables > Actions**](https://github.com/o0lp/o0lp-site/settings/secrets/actions), as `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Run the [**CI** workflow](https://github.com/o0lp/o0lp-site/actions/workflows/ci.yml) on `main`.

## The contact form

`sites/home/worker.js` mails each message from `/contact` with [Cloudflare Email Service](https://developers.cloudflare.com/email-service/). Sending to a verified address is free (checked on 27 December 2026). It keeps no copy. One visitor can send three messages an hour and five a day, and not the same one twice in a day. Everyone together can send 100 a day. The limits are at the top of that file, and a Durable Object counts them. It forgets a visitor's IP address after a day.

A message that looks like a mass mailing for services, such as SEO, gets `[Possible ad]` at the start of its subject. That is all: every message still arrives, because losing a real one is worse than reading an ad. A message is only marked when it is about such a service, and either offers it and has a link or a typical way of asking for contact, or says what is wrong with the site and asks for a call, a number or interest. Whoever chose “I'd like to buy an app”, or writes about buying, is never marked. The patterns are at the top of `worker.js`, and know English only. When an ad gets through or a real message is marked, add it to `tests/contact.spec.js` first, without names or addresses.

Set it up once:

1. In Cloudflare, open **Compute > Email Service > Email Routing**, choose o0lp.com and turn it on. It replaces the mail (MX) records that are there.
2. Add the mailbox that should get the messages as a destination address, and open the link in the email that Cloudflare sends to it.
3. Add the same address in this repository under [**Settings > Secrets and variables > Actions**](https://github.com/o0lp/o0lp-site/settings/secrets/actions), as `CONTACT_EMAIL`. Never write it in a file, because this repository is public.
4. Run the **CI** workflow on `main`, then send yourself a message at https://o0lp.com/contact.

Until then the form says that it is not working, and the tests of the live site fail. If messages stop later, look at the logs of the Worker `o0lp-home`. They hold the reason, never a message.

## Checks of the live sites

Twice an hour, the [Live sites](../.github/workflows/live-sites.yml) workflow checks that every published site is up and does the main thing that people come for, also the sites from other repositories. [What it checks](../automation/README.md#the-checks-through-the-day). When it fails three times in a row, GitHub emails the owner. It is free, because this repository is public.

A [timer](https://developers.cloudflare.com/workers/configuration/cron-triggers/) of the Worker `o0lp-home` starts it. GitHub's own schedule is only the spare: on 28 December 2026 it had started none of the runs of the first seven hours. The free plan allows five timers in the account, and this uses one. The timer needs a key:

1. In GitHub, make a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for only this repository, with **Actions** set to **Read and write** and nothing else.
2. Add it in this repository under [**Settings > Secrets and variables > Actions**](https://github.com/o0lp/o0lp-site/settings/secrets/actions), as `LIVE_CHECKS_TOKEN`.
3. Run the **CI** workflow on `main`.

When the key runs out, o0lp.com sends one email a day that says so. Repeat these steps then. Until there is a key, only the spare works.

## Domains

`host` in `site.json` is the address. The deployment makes its DNS record and certificate, so don't add them by hand. If a record with that name already exists, for example from an earlier host, that one site fails to deploy and the others go ahead. Delete the old record under [**DNS > Records**](https://dash.cloudflare.com/?to=/:account/o0lp.com/dns/records) and run the **CI** workflow again. Other names are not affected.

An address outside o0lp.com, such as bidcarver.com, fetchlystudio.com or tdeefit.com, has to be an active domain in the same Cloudflare account. The token needs **Workers Routes** for it ([Cloudflare](https://developers.cloudflare.com/workers/authorization/workers/)), which ours has for every domain. Check both before the merge: otherwise that address fails to deploy, and an old address that forwards to it leads nowhere. A domain and its `www` are two folders.

If you delete or rename a site's folder, its old Worker stays online. Delete it in the Cloudflare dashboard.
