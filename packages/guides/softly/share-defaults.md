---
title: How to set defaults for all your tests
description: Set the options of your soft assertions once for a whole test project, run the tests in parallel, and catch a class that forgot the base class.
---
Put your settings in one base class, and every test follows them.

## Set the defaults

1. Make an abstract class that inherits the base class of Softly.
2. Return your options from `AssertionLogOptions`.
3. Inherit your own class in each test class.

<!-- example:share-defaults -->

- `IgnoreCase` compares texts without looking at capitals. One check can still say otherwise, as the second test does.
- `LogPassingAssertions` set to false leaves passed checks out of the test output.
- `MaxDetailLength` shortens long values, such as a whole page.

[All options](/docs/logging#assertion-options) are in the reference.

## Run the tests in parallel

Each test has a report of its own, so tests can run at the same time without mixing them up. `[Parallelizable(ParallelScope.All)]` above does this for one class. Your own shared data still has to be safe for that.

## Catch a class that forgot the base class

A check in a class without the base class has no report to go to, so its failure would be lost. Make that an error for the whole project:

<!-- example:require-scope -->

Setting the environment variable `SOFTLY_REQUIRE_SCOPE=true` does the same.
