---
title: How to wait for loading to end in Playwright
description: Playwright waits for one element by itself. See how to wait until every spinner on a page is gone, and when you need no extra wait at all.
---
Playwright already waits before it clicks or types. You need more only when several things have to happen first.

## Wait until every spinner is gone

1. Write a locator that matches all of them.
2. Wait until [[each is hidden // none is visible // none is visible // none is visible]].
3. Check the page.

<!-- example:playwright -->

The example opens a page of [Testers Playground](https://testersplayground.com/), a free site that is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address:

<!-- example:practice -->

[[Each spinner gets the full time limit. The list is made when the wait starts, so a spinner that appears later isn’t in it. If the first one comes late, wait for the content instead. // `expect` is part of Playwright, so this needs no Waitr. It counts again until no spinner is left. If the first one comes late, wait for the content instead. // The wait counts again until no spinner is left. If the first one comes late, wait for the content instead. With the test runner of Playwright, `expect(spinners).toHaveCount(0)` does the same. // The wait counts again until no spinner is left. If the first one comes late, wait for the content instead. The assertions of Playwright can do the same: `assertThat(spinners).hasCount(0)`.]]

## When you need no extra wait

| To wait for | Use Playwright itself |
|---|---|
| One element | [[`page.GetByText("Saved").WaitForAsync()` // `page.get_by_text("Saved").wait_for()` // `page.getByText("Saved").waitFor()` // `page.getByText("Saved").waitFor()`]] |
| An address | [[`page.WaitForURLAsync("**/orders")` // `page.wait_for_url("**/orders")` // `page.waitForURL("**/orders")` // `page.waitForURL("**/orders")`]] |
| An answer from the server | [[`page.RunAndWaitForResponseAsync(...)` // `page.expect_response(...)` // `page.waitForResponse(...)` // `page.waitForResponse(...)`]] |

## Older pages with jQuery or AngularJS

[[`PlaywrightWait.ForPageReadyAsync(page, timeout)` waits until the page has loaded and no request of jQuery or AngularJS 1 is running. It knows nothing about newer frameworks. For those, wait for something that the visitor sees. // `page.wait_for_function("() => !window.jQuery || jQuery.active === 0")` waits until no request of jQuery is running. With newer frameworks, wait for something that the visitor sees. // `page.waitForFunction(() => !window.jQuery || jQuery.active === 0)` waits until no request of jQuery is running. With newer frameworks, wait for something that the visitor sees. // `page.waitForFunction("() => !window.jQuery || jQuery.active === 0")` waits until no request of jQuery is running. With newer frameworks, wait for something that the visitor sees.]]
