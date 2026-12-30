---
title: How to test that an API is fast enough
description: Give an API request a time limit, tell a timeout from other errors, and check how long the answer took.
---
There are two questions here: when should the test give up, and was the answer fast enough?

## Give up after a while

Without a limit, a request waits for 100 seconds. Set a shorter one for this request:

<!-- example:limit-time -->

The example uses the free API of [Practice Automation](https://practice-automation.o0lp.com/api-docs), which is made for this, so you can run it as it is. `Practice` holds its address. Put the address of your own API there later:

<!-- example:practice -->

The error is a `TaskCanceledException`. The `TimeoutException` inside it tells you that the time ran out, and that nobody stopped the test.

## Check how long it took

<!-- example:check-time -->

`ExecutionTime` is the time from sending the request to having the whole body.

## Good to know

- The first request opens a connection and is slower. Send one before you measure.
- One slow answer proves little. Choose a limit that only a real problem breaks, or the test fails at random.
- This checks one request. For many users at once, use a tool for load tests.
