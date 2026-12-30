---
title: How to wait for a page in Selenium
description: Wait in Selenium until an element is there and visible, ignore the errors that are normal while a page loads, and avoid mixing two kinds of waits.
---
A page builds itself up after it has opened. Wait for the thing that you need, not for the page.

## Wait for an element

1. Make a wait with a time limit[[ and an interval // and an interval // and an interval // ]].
2. Two errors are normal while a page is changing: the element isn’t there yet, or it was just replaced. [[Ignore both. // Selenium ignores the first by itself. Name the second. // Ignore both. // These conditions ignore both by themselves.]]
3. [[Return the element when it is ready, and `null` when it isn’t. // Return the element when it is ready, and `None` when it isn’t. // Return the text when the element is visible, and `false` when it isn’t. // Say what you wait for with `ExpectedConditions`.]]

<!-- example:selenium -->

The example opens a page of [Testers Playground](https://testersplayground.com/), a free site that is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address:

<!-- example:practice -->

`driver` is a normal [[`ChromeDriver` // `webdriver.Chrome` // `WebDriver` of Selenium // `ChromeDriver`]]. [[What you get from `Create` is Selenium’s own wait, so everything that you know about it still holds. // `WebDriverWait` is Selenium’s own wait, so this needs no Waitr. // `driver.wait` of Selenium works too. Waitr adds the errors to ignore and a clear message. // `WebDriverWait` is Selenium’s own wait, so this needs no Waitr.]]

## Don’t mix two kinds of waits

With an implicit wait, every search for an element waits by itself. Together with the wait above, times add up in ways that are hard to follow. If your project has an implicit wait, turn it off for one part:

<!-- example:implicit-wait -->

## If it times out

- Is the element in a frame? Switch to it first.
- Does the locator match something hidden that comes earlier in the page?
- Take a screenshot in the teardown of the test. [Browser testing](https://automation-framework.o0lp.com/docs/browser-testing.html) shows how.
