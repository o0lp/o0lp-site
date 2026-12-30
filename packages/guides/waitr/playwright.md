---
title: How to wait for loading to end in Playwright
description: Playwright waits for one element by itself. See how to wait until every spinner on a page is gone, and when you need no extra wait at all.
---
Playwright already waits before it clicks or types. You need more only when several things have to happen first.

## Wait until every spinner is gone

1. Write a locator that matches all of them.
2. Wait until each is hidden.
3. Check the page.

<!-- example:playwright -->

The example opens a page of [Practice Automation](https://practice-automation.o0lp.com/), a free site that is made for this, so you can run it as it is. `Practice` holds its address:

<!-- example:practice -->

Each spinner gets the full time limit. The list is made when the wait starts, so a spinner that appears later isn’t in it. If the first one comes late, wait for the content instead.

## When you need no extra wait

| To wait for | Use Playwright itself |
|---|---|
| One element | `page.GetByText("Saved").WaitForAsync()` |
| An address | `page.WaitForURLAsync("**/orders")` |
| An answer from the server | `page.RunAndWaitForResponseAsync(...)` |

## Older pages with jQuery or AngularJS

`PlaywrightWait.ForPageReadyAsync(page, timeout)` waits until the page has loaded and no request of jQuery or AngularJS 1 is running. It knows nothing about newer frameworks. For those, wait for something that the visitor sees.
