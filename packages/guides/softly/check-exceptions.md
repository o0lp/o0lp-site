---
title: How to check that something fails
description: Test that code throws the right exception with the right message, also in async code, without ending the test at the first surprise.
---
A test of an error has two parts: the right error comes, and it doesn’t come when all is well.

The examples use a small cart:

<!-- example:cart -->

## Check the error

1. Run the code that should fail inside `Throws`, with the type of error that you expect.
2. Use the error that comes back to check its details. It is `null` when nothing was thrown, so read it with `?.`.
3. Check that a valid call works.

<!-- example:check-exceptions -->

If nothing is thrown, the test goes on, and the report says so:

<!-- output:check-exceptions -->

The whole [bug report](/docs/bug-reports) also has the steps and the environment.

## Check the message, and async code

Await the check. Without `await`, the test ends before the error comes.

<!-- example:check-async-exceptions -->

Check only the part of a message that matters. Tests that compare a whole sentence fail when somebody corrects a comma.

## Good to know

A more specific type of error also passes. To allow only the exact type, pass `exactType: true` to `Throws`.
