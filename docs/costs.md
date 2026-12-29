# Costs and limits

The sites must stay free to run, also with many visitors, until they earn money. The owner asked for this on 27 December 2026. Limits and prices were checked that day. Look them up again before relying on them.

## Why growth costs nothing here

- **Pages are static files.** Cloudflare serves them [free and without a limit](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). The forwarding addresses, such as www.o0lp.com, are rules in a file and count as static files too.
- **The free plan can't send a bill.** When a [daily limit](https://developers.cloudflare.com/workers/platform/limits/) is reached, the code stops until midnight UTC and the pages stay up.
- **All sites share those limits**, because they are in one Cloudflare account: 100,000 requests a day that run code, 100,000 to Durable Objects, and 100,000 saved rows. The practice site, Many Skies and SportsCardle count too, from their own repositories.
- **Downloads of the desktop apps** have an address of ours that [forwards to a GitHub release](downloads.md), and trailers come from YouTube. Neither costs us anything.
- **automation-framework.o0lp.com** is on GitHub Pages, which is free and has a [soft limit of 100 GB a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). A first visit takes about 0.7 MB, so that is roughly 150,000 first visits. Move it to Cloudflare before then.

## Rules

- Keep a page static. Add code only when a page can't work without it, and only under `/api/`.
- A page must still say what it says when the code behind it is out of requests.
- Never let a page ask the server again and again. Keep answers in the browser when they don't change.
- Limit each visitor before anything is stored or mailed, as the contact form does.
- Don't turn on [Workers Cache](https://developers.cloudflare.com/workers/cache/) for a site with static files. It makes them count as paid requests.
- Don't put large files here. Short demos of a few MB are fine, because static files are free: see [demo-videos.md](demo-videos.md). Trailers go on YouTube.
- Don't add a service that bills by use without asking the owner.
- An optional [account](accounts.md) costs nothing until somebody signs in. A device with one asks when it opens, at most every ten minutes, and about a minute after a change. That is one or two of the 100,000 requests a day.

## If a limit gets close

1. See which Worker uses it, in the Cloudflare dashboard under **Workers & Pages**.
2. Make that one ask less.
3. The paid plan is $5 a month and [includes 10 million requests](https://developers.cloudflare.com/workers/platform/pricing/). It is the owner's choice. Before anything else, set a [spending limit](https://developers.cloudflare.com/billing/manage/spend-management/) for Workers and one for Durable Objects. They stop the code, not the pages, and with a delay, so the bill can end a little higher.
