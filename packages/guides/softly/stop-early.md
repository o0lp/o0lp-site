---
title: How to stop a test when a step fails
description: Stop a test at once when a later check would make no sense, and group checks into steps, while the other soft assertions keep going.
---
Soft assertions go on after a failure. Sometimes that makes no sense: without an order, its total can’t be checked, and the test would end with a confusing error.

## Stop at one important check

Pass `failHard: true` to the check that the rest depends on:

<!-- example:fail-hard -->

The report then has the real reason, and nothing after it:

<!-- output:stop-early -->

The whole [bug report](/docs/bug-reports) also has the steps and the environment.

Failures from before that check are still reported.

## Stop after a step

Group the checks of one step in `Soft`. All of them run. If one failed, or something in the step threw an error, the test ends there:

<!-- example:soft-step -->

The name of the step is used in the report when the step ends with an unexpected error. For a step that awaits something, use `SoftAsync`.

## Which one to choose

| When | Use |
|---|---|
| The checks don’t depend on each other | Nothing, just write them |
| One value has to be there for the rest | `failHard: true` |
| The next step only makes sense when this one is right | `Soft` or `SoftAsync` |
