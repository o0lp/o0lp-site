---
title: How to test without the real server
description: Replace the server with a few lines of code, so that a test runs without a network, is fast, and can show answers that are hard to get.
---
Some answers are hard to get from a real server, such as an outage. For those, let the test answer by itself.

## Write the stand-in

It takes the place of the network and gives each request to a function of yours:

<!-- example:stub-handler -->

## Use it

1. Give an `HttpClient` the stand-in, with the answer you want.
2. Set it as the `Client` of the request.
3. Check what your code does with the answer, and what was asked.

<!-- example:use-stub -->

## Answers to try

| To see how your code copes with | Answer |
|---|---|
| An outage | `new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)` |
| A broken connection | `throw new HttpRequestException("refused")` |
| Something that isn’t JSON | `new StringContent("<h1>Sorry</h1>", Encoding.UTF8, "text/html")` |

A stand-in only proves that your code works with the answers that you made up. Keep some tests that use the real server.
