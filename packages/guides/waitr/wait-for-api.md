---
title: How to wait for an API to finish something
description: Start a job through an API, ask for its state until it is done, and use the finished result in your test, with a clear time limit.
---
Shipping an order, making a report or sending an email happens after the API has answered. Ask for the state until it is the one you need.

## Wait for the right answer

1. Start the work, and stop if that failed.
2. [[Make a `Waiter` with a time limit, an interval, and a description of what you wait for. // Give `wait_until` a time limit, and a description of what you wait for. // Give `waitUntil` a time limit, and a description of what you wait for. // Make a `Waiter` with a time limit, and a description of what you wait for.]]
3. [[In `UntilValueAsync`, read the state once and return it. Pass the token on, so that the time limit can end a request that hangs. // In the condition, read the state once and return it. Give the client a time limit too, because the wait can’t end a request that hangs. // In the condition, read the state once and return it. Pass the signal on, so that the time limit can end a request that hangs. // In the condition, read the state once and return it. A request that hangs ends with the time limit.]]
4. Say which answer is the right one.
5. Use the result. It is the answer that matched.

<!-- example:wait-for-api -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

This example sends its requests with [Fetchly](https://fetchly.o0lp.com). Any HTTP client works.

## Good to know

- Repeat only the question, never the work. A request that starts work belongs before the wait.
- An error in the question ends the wait at once. To wait for a service that is still starting, [ignore that error](ignore-errors.md).
- If the job can also fail, accept both ends: [[`job => job.Status is "succeeded" or "failed"` // `lambda job: job["status"] in ("succeeded", "failed")` // `(job) => job.status === "succeeded" || job.status === "failed"` // `job -> Set.of("succeeded", "failed").contains(job.status())`]]. Then check which one it was, and the test doesn’t wait for the whole time limit.
