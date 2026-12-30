---
title: How to save evidence when a check fails
description: Save a response body, a screenshot or a log file at the moment a soft assertion fails, so that you see what the program showed.
---
The moment after a failure is the best time to save what the program showed. Softly calls your code for each failure, before the test goes on.

## Save something for each failure

1. [[Make a base class for the tests that need it. // Make a fixture for the tests that need it. // Make a setup file, and name it in the configuration of your test runner. // Make a base class for the tests that need it.]]
2. Set [[`OnFailure` in its options // `on_failure` // `onFailure` // `onFailure`]].
3. In that function, write a file and [[register it with `AddResultFilePath` // print its path // print its path // print its path]].

<!-- example:keep-evidence -->

The test remembers what it saw, and nothing else changes:

<!-- example:use-evidence -->

[[With NUnit and MSTest, the file is attached to the test result, and your test window or build server shows it. xUnit has no attachments here. Write the path to the test output instead. // pytest shows the path below the failed test. On a build server, keep the folder as an artifact. // The test runner shows the path in its output. On a build server, keep the folder as an artifact. // The path is in the output of the test. On a build server, keep the folder as an artifact.]]

For a browser test, take a screenshot in the same place. [Browser testing](https://automation-framework.o0lp.com/docs/browser-testing.html) has complete examples.

## Write the results to a file

<!-- only:csharp -->
Set two environment variables before you run the tests, and each test writes a log file:

```shell
export SOFTLY_ENABLE_OUTPUT_LOGS=true
export SOFTLY_LOG_DIRECTORY=TestResults/Softly
dotnet test
```

[Logs and reports](/docs/logging) has all settings.
<!-- end -->

<!-- only:python -->
Set an environment variable before you run the tests, and the report of each failed test goes into one file:

```shell
export SOFTLY_BUG_REPORT_FILE=softly.md
pytest
```
<!-- end -->

<!-- only:typescript -->
Set an environment variable before you run the tests, and the report of each failed test goes into one file:

```shell
export SOFTLY_BUG_REPORT_FILE=softly.md
npx vitest run
```
<!-- end -->

<!-- only:java -->
Set an environment variable before you run the tests, and the report of each failed test goes into one file:

```shell
export SOFTLY_BUG_REPORT_FILE=softly.md
mvn test
```
<!-- end -->

## Good to know

- If your own function fails, the failure of the check stays.
- A saved file isn’t searched for passwords. [Hide secrets](hide-secrets.md) explains what is.
