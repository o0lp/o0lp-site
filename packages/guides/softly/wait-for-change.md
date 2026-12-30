---
title: How to check something that takes a moment
description: Check a result that isn’t there yet, such as a sent email or a shipped order, by asking again until it is true or the time is up.
---
Work in the background finishes a moment later. A fixed pause is either too short or too long. Ask again until the answer is right.

## Wait until it is true

1. Write a condition that asks once and returns true or false.
2. Say how long it may take at most, and how often to ask.
3. [[Await the check. // Check whether it came true. // Check whether it came true. // Check whether it came true.]]

<!-- example:wait-for-change -->

[[The wait is part of Softly. // The wait comes from [Waitr](https://waitr.o0lp.com). // The wait comes from [Waitr](https://waitr.o0lp.com). // The wait comes from [Waitr](https://waitr.o0lp.com).]]

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

It goes on as soon as the condition is true. If the time runs out, the test goes on and reports one failure:

<!-- output:wait-for-change -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

## Good to know

- [[An error in the condition counts as “not yet”. A wrong address therefore looks like a slow server. Try the condition once by itself when you write it. // An error in the condition ends the test at once. To go on after one that is normal, name it in `ignore`. // An error in the condition ends the test at once. To go on after one that is normal, accept it in `ignore`. // An error in the condition ends the test at once. To go on after one that is normal, name it in `ignoring`.]]
- Leave the time limit generous, because a passing test never uses all of it.
- To use the value that you waited for, or to stop the test when it doesn’t come, [wait for the value](https://waitr.o0lp.com/docs/wait-for-api) with Waitr.
