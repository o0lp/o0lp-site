---
title: How to sign in once for all tests
description: Get a token one time, send it with every API request, and test what happens without it. The password stays out of the code.
---
Signing in for every test is slow, and some servers block it. Do it once and share the token.

## Get the token once

1. Put the password in an environment variable or in the secrets of your build server, never in the code.
2. Sign in inside a `Lazy`. The first test that needs the token gets it, and all others wait for the same one, also when they run in parallel.
3. Give the tests a method that makes a request with the token.

<!-- example:sign-in -->

## Use it

<!-- example:use-sign-in -->

The second test matters as much as the first: it checks that the page is closed to strangers.

## Other ways to sign in

| The API wants | Use |
|---|---|
| A user name and password with each request | `.WithBasicAuth(user, password)` |
| A key in a header | `.WithHeader("X-Api-Key", key)` |
| A cookie | A [client of your own](/docs/clients#caller-configured-clients) with cookies turned on |

## Good to know

- To test two users at the same time, get two tokens. The token belongs to the request and not to a shared client, so they can’t mix.
- If the token runs out during a long run, sign in once for each test class.
