---
title: How to keep secrets out of a report
description: See which passwords and tokens Softly hides by itself in a test report, and add a rule of your own for customer numbers or other personal data.
---
Test reports are copied into tickets and chats. What is secret should never get into them.

## What is hidden already

Softly masks values for common names such as `password`, `token`, `api_key` and `client_secret` in JSON, addresses and connection strings. This is on by default, but it is a safety net, not a guarantee: some authorization credentials may remain visible. For example, the released C# version does not mask `Authorization: Token …` or `X-Auth-Token: …` in plain text. Remove credentials before including data in a test, and check reports before sharing them.

## Hide something of your own

1. [[Make a base class for your tests. // Open `conftest.py`, which pytest reads before the tests. // Make a setup file, and name it in the configuration of your test runner. // Make a base class for your tests.]]
2. Set [[`Redact` in its options // `redact` // `redact` // `redact`]] to a function that takes a text and returns it without the secret.

<!-- example:hide-secrets -->

[[Inherit that class. The tests stay as they were. // The tests stay as they were. // The tests stay as they were. // Inherit that class. The tests stay as they were.]]

<!-- example:use-hidden-secrets -->

Here, two checks failed. The customer number is hidden by the function above, and the password by Softly:

<!-- output:hide-secrets -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

## Check that it works

Write one test that fails on purpose with a made-up secret, look at the report, and delete the test.

## What is not hidden

- Text that you write yourself with [[`Logging.Info` // `print` // `console.log` // `System.out`]] or the test framework.
- Files that you save, such as screenshots.
- The names of tests, which are in every report.
