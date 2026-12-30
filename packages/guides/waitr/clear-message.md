---
title: How to see why a wait timed out
description: Make a timeout say what the test was waiting for and what it saw last, so that you understand the failure without running it again.
---
“The operation has timed out” tells you nothing. Say what the test was waiting for.

## Name what you wait for

Set `Description` on a `Waiter`. It completes the sentence “waiting for …”:

<!-- output:clear-message -->

Many attempts mean that the condition never became true. One attempt means that a single look took all the time.

## Show the last value

Often the best hint is what was there instead. Remember it in the condition, and use it in the message:

<!-- example:clear-message -->

The failure then reads:

<!-- output:last-value -->

`UntilValueAsync` remembers the last value for you, and turns the timeout into a whole bug report. See [Bug reports](/docs/bug-reports).

## Good to know

- `TryUntilAsync` returns false when the time is up. `UntilAsync` throws an error with the description in it.
- Don’t put passwords or personal data in the description, because it ends up in reports.
