# Accounts

TDEE Fit has an optional account that keeps badges, points and unlocked themes the same on the website and in the app. `"accounts": true` in its `site.json` switches it on. Nobody needs one, and no page asks for one: **Sign in** is a link at the top of every page, to `/account`. The owner wanted it there from the start, not far down on `/badges` (2026-12-30).

## The top right says who is signed in

The owner asked for this on 2026-12-30, for every app and site with accounts, after playing a day signed out without seeing it:

- The top right of every page says **Sign in**, or the person's name when the app knows one, or else **Signed in**. It leads to the account.
- It's right from the first moment, without a word that changes while the page loads.
- When a sign-in ends by itself, a line on the page says **You were signed out** and that nothing is lost, with **Sign in** and **Not now**. It stays until somebody answers. Whoever signs out or deletes the account doesn't see it.
- Only the answer 401 of the server ends a sign-in. Any other answer is a server in trouble.
- Each of these has a test.

## One account, two ways in

Also asked for by the owner on 2026-12-30, for every app and site with accounts:

- The page says why somebody can add both Google and Apple: they open one account, and nobody is signed in twice. It's marked as optional.
- **Sign out** asks first. It says that only this device is signed out, that everything stays here and in the account, and that each way in stays connected.

## How the sign is made

Here, `build.mjs` writes the link, `theme.js` sets `data-signed-in` before the page shows, and `account.js` keeps `tdee-ended` and shows the line.

## What is kept

- A hash of the number that Google or Apple gives a person, which of the two it was, and when the account was made.
- A hash of the key of each device, for 180 days.
- What it takes to end the sign-in at Apple when the account is deleted.
- One text for each account: badges with their day, the badges on the card, and the points and themes of the app.

Never kept: a name, an email address, a picture, a purchase, or anything about food, body or training. Badges of the app that would say something about those stay on the phone.

[privacy/privacy.json](../privacy/privacy.json) has every table and column, and a test makes sure that deleting an account empties them.

The results on the dashboard (`tdee-numbers`, written only by `numbers.js`) stay in the browser. They change owner with the badges, so a second person never sees them, and they never go into the saved text.

The server makes its tables itself, so nobody has to paste SQL.

## How two devices become one

- Badges: everything that either has, with the earlier day.
- The card: the one that was changed last.
- The website shows its own badges, and only says how many the app has. It gives back every field of the app as it was.
- A second person in the same browser starts new. The badges from before wait under their owner and come back with them.
- When the account was deleted, also from another device, what is in this browser goes into the next account. `GET /api/me?was=<id>` answers `gone` for an account that no longer exists.
- What this version can't read is never written over.

## The parts

| File | What it does |
| --- | --- |
| `server/sign-in.js` | Signing in, out and deleting, for a website and an app. It knows nothing about badges. |
| `server/accounts.js` | The saved text, and a limit for each visitor |
| `sites/tdee-fit/worker.js` | Starts both |
| `sites/tdee-fit/account.js` | The buttons, and bringing badges together. It loads only on `/account` and for somebody who is signed in. |
| `scripts/local-accounts.mjs` | A database in memory, and a page that stands in for Google and Apple |

`ACCOUNTS=on npm run dev` shows it at http://tdee-fit.localhost:4173/account. Type any name to sign in. `tests/accounts.spec.js` always tests it, also while it is off. The regression suite tests the buttons when they are on the page.

In the pages, `<!-- if:accounts -->` … `<!-- else:accounts -->` … `<!-- end:accounts -->` holds what they say with and without accounts.

## Switch it on

All steps are done since 2026-12-29 except trying both ways with real accounts.

Only the owner can do the first four, because they need the accounts at Cloudflare, Google and Apple.

1. Make a D1 database called `tdee-fit` and put its id under `worker` in `sites/tdee-fit/site.json`:
   `"d1_databases": [{ "binding": "DB", "database_name": "tdee-fit", "database_id": "…" }]`. The id is not a secret. Done on 2026-12-29.
2. The deploy token needs nothing more for that: [Cloudflare says](https://developers.cloudflare.com/workers/authorization/workers/) that a Worker with a database can be deployed without permission for the database (read on 2026-12-29). If a deployment is refused all the same, add **D1: Edit** to the token.
3. Google: an OAuth client for the web that comes back to `https://tdeefit.com/api/signed-in`. Its number is `GOOGLE_CLIENT_ID` in `vars`. Done on 2026-12-29.
4. Apple: "Sign in with Apple" for the app, a Services ID that comes back to `https://tdeefit.com/api/signed-in/apple`, and a key. In `vars`: `APPLE_TEAM`, `APPLE_KEY_ID`, `APPLE_SERVICE` and `APPLE_APP`. In the Worker `o0lp-tdee-fit` at Cloudflare, as secrets: `GOOGLE_CLIENT_SECRET` and `APPLE_KEY`. A deployment keeps them. Never put them in a file or a chat.
5. Set `"accounts": true`, and try both ways on the live site, deleting included. Without the two secrets the buttons lead to a page that says the way in is switched off.
