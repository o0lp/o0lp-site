---
title: How to keep secrets out of a report
description: See which passwords and tokens Softly hides by itself in a test report, and add a rule of your own for customer numbers or other personal data.
---
Test reports are copied into tickets and chats. What is secret should never get into them.

## What is hidden already

The values of names such as `password`, `token`, `api_key` and `client_secret` are replaced in JSON, addresses and connection strings. So is everything after `Authorization:`. You don’t need to turn this on.

## Hide something of your own

1. Make a base class for your tests.
2. Set `Redact` in its options to a method that takes a text and returns it without the secret.

<!-- example:hide-secrets -->

3. Inherit that class. The tests stay as they were.

<!-- example:use-hidden-secrets -->

Here, two checks failed. The customer number is hidden by the method above, and the password by Softly:

<!-- output:hide-secrets -->

The whole [bug report](/docs/bug-reports) also has the steps and the environment.

## Check that it works

Write one test that fails on purpose with a made-up secret, look at the report, and delete the test.

## What is not hidden

- Text that you write yourself with `Logging.Info` or the test framework.
- Files that you attach, such as screenshots.
- The names of tests, which are in every report.
