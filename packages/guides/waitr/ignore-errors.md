---
title: How to wait for a service to start
description: Keep waiting while a service refuses connections, without hiding other errors, and keep the last error for the report.
---
While a service is starting, a request doesn’t return “no”. It fails. By default, that ends the wait, because an error is usually a real problem. Say which one is expected.

## Ignore one kind of error

1. Set `IgnoreException` to the type of error that is normal while you wait.
2. Return whether the service is ready.

<!-- example:ignore-errors -->

The example uses the free API of [Practice Automation](https://practice-automation.o0lp.com/api-docs), which is made for this, so you can run it as it is. `Practice` holds its address. Put the address of your own API there later:

<!-- example:practice -->

In this example, the service answers 503 twice and then 200. `EnsureSuccess` turns a 503 into an `HttpRequestException`. A connection that breaks gives the same error, so the wait goes on after both.

## If the time runs out

The `TimeoutException` holds the last ignored error in `InnerException`, so you see why the service didn’t answer.

## Good to know

- Name one type. With `_ => true`, a typing mistake in the address looks like a slow service, and you wait for the whole time limit.
- Look into the error when the type alone says too little: `error is HttpRequestException { StatusCode: null }` is a connection that failed.
- A test that was cancelled always stops, whatever you ignore.
