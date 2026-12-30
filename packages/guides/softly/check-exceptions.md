---
title: How to check that something fails
description: Test that code fails with the right error and the right message, also in asynchronous code, without ending the test at the first surprise.
---
A test of an error has two parts: the right error comes, and it doesn’t come when all is well.

The examples use a small cart:

<!-- example:cart -->

## Check the error

1. Run the code that should fail inside [[`Throws` // `verify_raises` // `verifyThrows` // `verifyThrows`]], with the type of error that you expect.
2. Use the error that comes back to check its details. [[It is `null` when nothing was thrown, so read it with `?.`. // It is in `caught.exception`, after the block. // It is `undefined` when nothing was thrown, so read it with `?.`. // It is an `Optional`, which is empty when nothing was thrown.]]
3. Check that a valid call works.

<!-- example:check-exceptions -->

If nothing is thrown, the test goes on, and the report says so:

<!-- output:check-exceptions -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

## Check the message, and asynchronous code

[[Await the check. Without `await`, the test ends before the error comes. // Put `await` inside the block. Without it, the call never runs. // Await `verifyRejects`. Without `await`, the test ends before the error comes. // Wait for the end inside the check, here with `join`. Without that, the test ends before the error comes.]]

<!-- example:check-async-exceptions -->

Check only the part of a message that matters. Tests that compare a whole sentence fail when somebody corrects a comma.

## Good to know

A more specific type of error also passes. [[To allow only the exact type, pass `exactType: true` to `Throws`. // To allow only the exact type, check `type(caught.exception)` too. // To allow only the exact type, check `error?.constructor` too. // To allow only the exact type, check its `getClass()` too.]]
