---
title: How to sign in once for all tests
description: Get a token one time, send it with every API request, and test what happens without it. The password stays out of the code.
---
Signing in for every test is slow, and some servers block it. Do it once and share the token.

## Get the token once

1. Put the password in an environment variable or in the secrets of your build server, never in the code.
2. Sign in [[inside a `Lazy` // in a fixture for the whole session // in a function that keeps its result // in a static field]]. The first test that needs the token gets it, and all others [[wait for the same one, also when they run in parallel // get the same one // in that file wait for the same one // wait for the same one, also when they run in parallel]].
3. Give the tests [[a method that makes a request // a client // a client // a client]] with the token.

<!-- example:sign-in -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

The practice site has a user named `standard`. Its password is on the [sign-in page](https://testersplayground.com/practice/login) for everybody to see, so put it in `PRACTICE_PASSWORD` before you run this.

## Use it

<!-- example:use-sign-in -->

The second test matters as much as the first: it checks that the page is closed to strangers.

## Other ways to sign in

| The API wants | Use |
|---|---|
| A user name and password with each request | [[`.WithBasicAuth(user, password)` // The header `Authorization` with `basic_auth(user, password)` // The header `Authorization` with `basicAuth(user, password)` // The header `Authorization` with `Client.basicAuth(user, password)`]] |
| A key in a header | [[`.WithHeader("X-Api-Key", key)` // `headers={"X-Api-Key": key}` // `headers: { "X-Api-Key": key }` // `it.header("X-Api-Key", key)`]] |
| A cookie | [[A [client of your own](/docs/clients#caller-configured-clients) with cookies turned on // The header `Cookie`, with what the sign-in answered in `Set-Cookie` // The header `Cookie`, with what the sign-in answered in `Set-Cookie` // The header `Cookie`, with what the sign-in answered in `Set-Cookie`]] |

## Good to know

- To test two users at the same time, get two tokens. [[The token belongs to the request and not to a shared client, so they can’t mix. // Each has a client of its own, so they can’t mix. // Each has a client of its own, so they can’t mix. // Each has a client of its own, so they can’t mix.]]
- If the token runs out during a long run, sign in once for each [[test class // module // test file // test class]].
