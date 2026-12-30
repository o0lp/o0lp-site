---
title: How to wait for a page in Selenium
description: Wait in Selenium until an element is there and visible, ignore the errors that are normal while a page loads, and avoid mixing two kinds of waits.
---
A page builds itself up after it has opened. Wait for the thing that you need, not for the page.

## Wait for an element

1. Make a wait with a time limit and an interval.
2. Ignore the two errors that are normal while a page is changing: the element isn’t there yet, or it was just replaced.
3. Return the element when it is ready, and `null` when it isn’t.

<!-- example:selenium -->

The example opens a page of [Practice Automation](https://practice-automation.o0lp.com/), a free site that is made for this, so you can run it as it is. `Practice` holds its address:

<!-- example:practice -->

`driver` is a normal `ChromeDriver`. What you get from `Create` is Selenium’s own wait, so everything that you know about it still holds.

## Don’t mix two kinds of waits

With an implicit wait, every search for an element waits by itself. Together with the wait above, times add up in ways that are hard to follow. If your project has an implicit wait, turn it off for one part:

<!-- example:implicit-wait -->

## If it times out

- Is the element in a frame? Switch to it first.
- Does the locator match something hidden that comes earlier in the page?
- Take a screenshot in the teardown of the test. [Browser testing](https://automation-framework.o0lp.com/docs/browser-testing.html) shows how.
