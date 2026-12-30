# The tour for first-time visitors

Asked for by the owner on 2026-12-30, for every site and every iPhone app. The owner chose how it asks: **a small card on websites, and a full welcome screen in apps**.

## Rules

- It asks **once**, on the start page. The answer, or no answer, counts for good. A site that can't remember that doesn't ask.
- It is never in the way. The card stays small, waits until no question about privacy is open, and leaves when somebody starts to fill in a form. Google [advises against](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials) dialogs that cover a page (read on 2026-12-30).
- An **automated browser is never asked**. Visitors of Testers Playground run tests, and a card in their way would break them.
- It has 3 to 5 steps of one or two short sentences. Each points at something real on the page.
- It can always be started again: with **Take the tour** at the bottom of the start page, or with `/#tour`.
- An app asks at its very first start and never later. Its settings start the tour again. Apple [wants it](https://developer.apple.com/design/human-interface-guidelines/onboarding) short, optional and easy to find later (read on 2026-12-30).
- Many Skies: nothing may cover the weather, so its website asks in the page, below the week. SportsCardle: never during a round, and no step shows anything of the day's questions.
- A site with one short page needs no tour. `soon` and `game-starter-kit` have none.

## Add or change one

Write `sites/<name>/tour.json`:

| Name | What it is |
|---|---|
| `title`, `line` | The question. `{steps}` becomes the number of steps. |
| `look` | `paper`, `ink`, `line`, `accent` and `on` (text on the accent), and if you like `radius` and `font`. Use the custom properties of the site, so that it follows the themes. |
| `steps` | `at` is `[data-testid=…]` of a part of the start page, with a `title` and a `text`. |

The build adds the script and the button, and stops when a step points at nothing. A step whose part is hidden is left out. When you change a start page, read its tour too. `tests/tour.spec.js` goes through every tour at two widths and with axe.

## In another repository

`shared/tour.js` and `shared/tour.css` have nothing of a single site in them. Other repositories have a copy, so **change them here first and then copy both**: SportsCardle, Many Skies, Testers Playground and the site of Softly.Automation. The options of `tour()` are described in the file.
