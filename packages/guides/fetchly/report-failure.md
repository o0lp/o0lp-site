---
title: How to report a failed API request
description: Print the request and response of a failed API test with one line, with tokens hidden, so that you can paste it into a bug report.
---
“Expected 200, got 404” isn’t enough to find a bug. The person who fixes it needs the address, the headers and the answer.

## Print the exchange when a check fails

<!-- example:report-failure -->

`Logging.FailCount` comes from Softly. With other assertions, print it before the first one that can end the test.

You get this text. The token is hidden:

<!-- output:report-failure -->

To get a whole bug report with a curl command that repeats the request, use `ToBugReport`. See [Bug reports](/docs/bug-reports).

## Stop with a short message

`EnsureSuccess` is for steps that only prepare the test. When one fails, the test ends with one line:

<!-- output:ensure-success -->

## Before you share it

- Headers and parts of the address with names such as `Authorization` or `token` are hidden. Bodies are not. Use `includeBodies: true` only when they hold nothing private.
- Bodies are cut after 4,096 characters.
