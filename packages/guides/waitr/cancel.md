---
title: How to stop a wait when the test is stopped
description: Pass the cancellation token of the test to each wait, so that a stopped or overdue test ends right away instead of after its timeout.
---
When you stop a test run, or a test takes too long, its waits should end too. They do when they know about it.

## Pass the token on

1. Let the test framework give your test a token.
2. Pass it to the wait as the last argument.

<!-- example:cancel -->

`[CancelAfter]` ends the whole test after 20 seconds, although this wait alone may take a minute.

| Framework | Where the token comes from |
|---|---|
| NUnit | A `CancellationToken` parameter, with `[CancelAfter]` |
| MSTest | `TestContext.CancellationToken` |
| xUnit v3 | `TestContext.Current.CancellationToken` |

## Timeout or stop

- A `TimeoutException` says that the condition didn’t become true in time.
- An `OperationCanceledException` says that somebody or something stopped the test.

Don’t catch the second one, or a stopped test goes on.

## Good to know

A condition that is running can’t be interrupted unless it gets the token too. `Waiter` passes one to async conditions. Hand it to your request, as in [waiting for an API](wait-for-api.md).
