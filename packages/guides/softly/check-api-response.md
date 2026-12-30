---
title: How to check a whole API response
description: Check the status, headers and JSON body of an API response in one test with soft assertions, and see every difference from a single run.
---
A response can be wrong in several ways at once. With soft assertions, one run tells you all of them: the status, the format and the body.

## Check the status, the format and the body

1. Send the request with the HTTP client that you already use.
2. Check the response itself: its status, content type and headers.
3. Compare the body with the JSON that you expect. Spaces and the order of the fields don’t matter. The order of a list does.

<!-- example:check-api-response -->

`Shop.Url` stands for the address of your own API.

## Read the report

This is what a similar test says about an order that doesn’t exist. It checks a header named `ETag` too:

<!-- output:check-api-response -->

The whole [bug report](/docs/bug-reports) also has the steps and the environment.

The second check, the content type, passed, so the report leaves it out. Each failure ends with the line in your test.

## Check only the fields that matter

A test that compares everything also fails when somebody adds a field. If that isn’t what you want to find out, read the body into a type and check a few fields:

<!-- example:check-some-fields -->

## Leave out what changes each time

Numbers, dates and ids differ in every run. Name them, and the comparison skips them at every level:

<!-- example:ignore-fields -->

## If it doesn’t work

- **The body is empty in the report.** Something read it before. Read it into a variable once, and check that.
- **The test stops with an exception.** The body wasn’t the JSON that your type expects. Check the status first, or [stop early](stop-early.md) when it is wrong.
