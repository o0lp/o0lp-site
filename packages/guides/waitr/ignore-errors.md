---
title: How to wait for a service to start
description: Keep waiting while a service refuses connections, without hiding other errors, and keep the last error for the report.
---
While a service is starting, a request doesn’t return “no”. It fails. By default, that ends the wait, because an error is usually a real problem. Say which one is expected.

## Ignore one kind of error

1. Set `IgnoreException` to the type of error that is normal while you wait.
2. Return whether the service is ready.

<!-- example:ignore-errors -->

In this example, the service first breaks the connection, then answers 503, and then 200. The first is the ignored error, and the second is a “no”.

## If the time runs out

The `TimeoutException` holds the last ignored error in `InnerException`, so you see why the service didn’t answer.

## Good to know

- Name one type. With `_ => true`, a typing mistake in the address looks like a slow service, and you wait for the whole time limit.
- Look into the error when the type alone says too little: `error is HttpRequestException { StatusCode: null }` is a connection that failed.
- A test that was cancelled always stops, whatever you ignore.
