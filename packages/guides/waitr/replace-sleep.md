---
title: How to replace a fixed pause in a test
description: Replace a sleep or another fixed delay in a test with a wait that ends as soon as the work is done, and fails clearly when it isn’t.
---
A pause of five seconds costs five seconds in every run, and it still fails on a slow day. A wait ends when the work is done.

## Before

This program does something in the background:

<!-- example:background-job -->

A test with [[`Thread.Sleep(5000)` // `time.sleep(5)` // a `setTimeout` of 5000 // `Thread.sleep(5000)`]] waits for five seconds, although the work takes a fraction of one.

## After

1. Find out what the pause was for. Here, the export has to be done.
2. Write that as a condition that is true or false.
3. Give it a generous time limit, and a short interval between two looks.

<!-- example:replace-sleep -->

The test goes on right after the condition is true. If it never is, the test ends with a [[`TimeoutException` // `WaitTimeoutError` // `WaitTimeoutError` // `WaitTimeoutException`]].

## Choose the numbers

| Number | A good start |
|---|---|
| Time limit | Several times longer than the slowest normal run. A passing test never uses it up. |
| Interval | 50 to 100 ms for something in your own program, 200 to 500 ms for a server |

## Good to know

- Check only one thing in the condition, and check the rest after the wait.
- To wait until something stops, use [[`Wait.WhileAsync` // `wait_while` // `waitWhile` // `whileTrue`]].
- To get true or false instead of an error, use [[`Wait.TryUntilAsync` // `try_wait_until` // `tryWaitUntil` // `tryUntil`]].
