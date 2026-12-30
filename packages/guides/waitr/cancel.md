---
title: How to stop a wait when the test is stopped
description: Connect each wait to its test, so that a stopped or overdue test ends right away instead of after the timeout of the wait.
---
When you stop a test run, or a test takes too long, its waits should end too. They do when they know about it.

## Connect the wait to the test

1. [[Let the test framework give your test a token. // Give the whole test a time limit with `asyncio.timeout`. // Let the test runner give your test a signal. // Give the whole test a time limit with `@Timeout`.]]
2. [[Pass it to the wait as the last argument. // Await the wait inside it. // Pass it to the wait as `signal`. // Wait as always. An interrupt ends the wait.]]

<!-- example:cancel -->

[[`[CancelAfter]` // `asyncio.timeout` // `timeout` of the test // `@Timeout`]] ends the whole test after 20 seconds, although this wait alone may take a minute.

<!-- only:csharp -->
| Framework | Where the token comes from |
|---|---|
| NUnit | A `CancellationToken` parameter, with `[CancelAfter]` |
| MSTest | `TestContext.CancellationToken` |
| xUnit v3 | `TestContext.Current.CancellationToken` |
<!-- end -->

<!-- only:python -->
Only the asynchronous waits can be stopped like this. Python can’t stop an ordinary function from outside, so `wait_until` ends when its own time is up.
<!-- end -->

<!-- only:typescript -->
| Test runner | Where the signal comes from |
|---|---|
| Vitest | `signal` in the first parameter of the test |
| `node:test` | `signal` in the first parameter of the test |
| Jest, Playwright | They have none. `AbortSignal.timeout(20_000)` is one of your own. |
<!-- end -->

<!-- only:java -->
In TestNG, `@Test(timeOut = 20_000)` does the same.
<!-- end -->

## Timeout or stop

- A [[`TimeoutException` // `WaitTimeoutError` // `WaitTimeoutError` // `WaitTimeoutException`]] says that the condition didn’t become true in time.
- [[An `OperationCanceledException` // A `CancelledError` // An `AbortError` // A `WaitInterruptedException`]] says that somebody or something stopped the test.

Don’t catch the second one, or a stopped test goes on.

## Good to know

[[A condition that is running can’t be interrupted unless it gets the token too. `Waiter` passes one to async conditions. Hand it to your request, as in [waiting for an API](wait-for-api.md). // An asynchronous condition that is running is stopped too, at its next `await`. // A condition that is running can’t be interrupted unless it gets the signal too. `waitUntil` passes one to the condition. Hand it to your request, as in [waiting for an API](wait-for-api.md). // A condition that is running is interrupted too. A call that ignores interrupts runs to its end.]]
