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

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

## Read the report

This is what a similar test says about a product that doesn’t exist. It checks a header named `Cache-Control` too:

<!-- output:check-api-response -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

The third check, the header, passed, so the report leaves it out. Each failure ends with the line in your test.

## Check only the fields that matter

A test that compares everything also fails when somebody adds a field. If that isn’t what you want to find out, read the body and check a few fields:

<!-- example:check-some-fields -->

## Leave out what changes each time

Numbers, dates and ids differ in every run. Name them, and the comparison skips them at every level:

<!-- example:ignore-fields -->

## If it doesn’t work

- **The body is empty in the report.** Something read it before. Read it into a variable once, and check that.
- **The test stops with an error.** The body wasn’t the JSON that the test expects. Check the status first, or [stop early](stop-early.md) when it is wrong.
