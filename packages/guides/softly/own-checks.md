---
title: How to write your own checks
description: Put checks that belong together in one method with a clear name, and keep the report pointing at the line in the test that called it.
---
When three tests check the same five things, give those five things a name.

## Write the check

1. Write a method that takes the value and does the checks.
2. Put what you are checking in each message. Several orders can be in one report.
3. Return the value, so that more checks can follow.
4. Add `[StackTraceHidden]`. The report then points at the test and not at this method.

<!-- example:own-check -->

## Use it

<!-- example:use-own-check -->

Each check in your method is still soft, so one call can report several problems. Both failures below point at the line in the test:

<!-- output:own-checks -->

The whole [bug report](/docs/bug-reports) also has the steps and the environment.

## Good to know

- Don’t catch errors in your own check, and don’t return true or false. The test needs neither.
- Keep it to things that are always true together. If a test needs four of the five checks, it needs another method.
