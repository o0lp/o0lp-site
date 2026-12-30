---
title: How to wait for a service to start
description: Keep waiting while a service refuses connections, without hiding other errors, and keep the last error for the report.
---
While a service is starting, a request doesn’t return “no”. It fails. By default, that ends the wait, because an error is usually a real problem. Say which one is expected.

## Ignore one kind of error

1. [[Set `IgnoreException` to the type of error that is normal while you wait. // In `ignore`, name the errors that are normal while you wait. // In `ignore`, accept the errors that are normal while you wait. // With `ignoring`, name the exceptions that are normal while you wait.]]
2. Return [[whether the service is ready // the answer of the service // the answer of the service // the answer of the service]].

<!-- example:ignore-errors -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

In this example, the service answers 503 twice and then 200. [[`EnsureSuccess` turns a 503 into an `HttpRequestException`. A connection that breaks gives the same error, so the wait goes on after both. // `ensure_success` turns a 503 into a `StatusError`. A connection that breaks is a `RequestError`. The wait goes on after both. // `ensureSuccess` turns a 503 into a `StatusError`. A connection that breaks is a `RequestError`. The wait goes on after both. // `ensureSuccess` turns a 503 into a `StatusException`. A connection that breaks is a `RequestException`. The wait goes on after both.]]

## If the time runs out

The [[`TimeoutException` // `WaitTimeoutError` // `WaitTimeoutError` // `WaitTimeoutException`]] holds the last ignored error in [[`InnerException` // `__cause__` // `cause` // `getCause()`]], so you see why the service didn’t answer.

## Good to know

- Name only what you expect. With [[`_ => true` // `Exception` // `() => true` // `Exception.class`]], a typing mistake in the code looks like a slow service, and you wait for the whole time limit.
- Look into the error when the type alone says too little: [[`error is HttpRequestException { StatusCode: null }` is a connection that failed. // In Python, `ignore` takes types only. For more, read the answer in the condition, and return `False` for “not yet”. // `error instanceof StatusError && error.response.status === 503` accepts only a 503. // `ignoring` also takes a function that gets the exception.]]
- A test that was cancelled always stops, whatever you ignore.
