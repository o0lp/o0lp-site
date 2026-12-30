---
title: How to set defaults for all your tests
description: Set the options of your soft assertions once for a whole test project, run the tests in parallel, and catch checks that no test collects.
---
Put your settings in one place, and every test follows them.

## Set the defaults

1. [[Make an abstract class that inherits the base class of Softly. // Open `conftest.py`, which pytest reads before the tests. // Make a setup file, and name it in the configuration of your test runner. // Make an abstract class for your tests.]]
2. [[Return your options from `AssertionLogOptions`. // Set your options with `configure`. // Set your options with `configure`. // Set your options with `Softly.configure` in a static block, which runs once.]]
3. [[Inherit your own class in each test class. // Put what every test needs in a fixture with `autouse=True`. // Put what every test needs in `beforeEach`. // Inherit your own class in each test class.]]

<!-- example:share-defaults -->

<!-- only:csharp -->
- `IgnoreCase` compares texts without looking at capitals. One check can still say otherwise, as the second test does.
- `LogPassingAssertions` set to false leaves passed checks out of the test output.
- `MaxDetailLength` shortens long values, such as a whole page.

[All options](/docs/logging#assertion-options) are in the reference.
<!-- end -->

<!-- only:python -->
`max_detail_length` shortens long values, such as a whole page. `step` says what the test did, and its text is in the steps of the report. [All options](https://github.com/o0lp/softly/tree/main/python#options) are in the README.
<!-- end -->

<!-- only:typescript -->
`maxDetailLength` shortens long values, such as a whole page. `step` says what the test did, and its text is in the steps of the report. [All options](https://github.com/o0lp/softly/tree/main/typescript#options) are in the README.
<!-- end -->

<!-- only:java -->
`maxDetailLength` shortens long values, such as a whole page. `Softly.step` says what the test did, and its text is in the steps of the report. [All options](https://github.com/o0lp/softly/tree/main/java#options) are in the README.
<!-- end -->

## Run the tests in parallel

Each test has a report of its own, so tests can run at the same time without mixing them up. [[`[Parallelizable(ParallelScope.All)]` above does this for one class. // With pytest, the package `pytest-xdist` does this: `pytest -n auto`. // Vitest runs files at the same time by itself. Tests in one file that run at the same time, as with `test.concurrent`, need a `softScope` each. // With JUnit, set `junit.jupiter.execution.parallel.enabled=true` in `junit-platform.properties`.]] Your own shared data still has to be safe for that.

## Catch a check that no test collects

<!-- only:csharp -->
A check in a class without the base class has no report to go to, so its failure would be lost. Make that an error for the whole project:

<!-- example:require-scope -->

Setting the environment variable `SOFTLY_REQUIRE_SCOPE=true` does the same.
<!-- end -->

<!-- only:python,typescript,java -->
A check that fails outside of a test has no report to go to. Softly then ends the program with an error at once, so nothing is lost. You don’t need to set anything.
<!-- end -->
