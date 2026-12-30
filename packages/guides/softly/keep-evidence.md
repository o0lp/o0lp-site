---
title: How to save evidence when a check fails
description: Save a response body, a screenshot or a log file at the moment a soft assertion fails, and attach it to the test result.
---
The moment after a failure is the best time to save what the program showed. Softly calls your code for each failure, before the test goes on.

## Save something for each failure

1. Make a base class for the tests that need it.
2. Set `OnFailure` in its options.
3. In that method, write a file and register it with `AddResultFilePath`.

<!-- example:keep-evidence -->

The test remembers what it saw, and nothing else changes:

<!-- example:use-evidence -->

With NUnit and MSTest, the file is attached to the test result, and your test window or build server shows it. xUnit has no attachments here. Write the path to the test output instead.

For a browser test, take a screenshot in the same place. [Browser testing](https://automation-framework.o0lp.com/docs/browser-testing.html) has complete examples.

## Write a log file for each test

Set two environment variables before you run the tests:

```shell
export SOFTLY_ENABLE_OUTPUT_LOGS=true
export SOFTLY_LOG_DIRECTORY=TestResults/Softly
dotnet test
```

[Logs and reports](/docs/logging) has all settings.

## Good to know

- If your own method fails, the report gets a warning, and the failure of the check stays.
- A saved file isn’t searched for passwords. [Hide secrets](hide-secrets.md) explains what is.
