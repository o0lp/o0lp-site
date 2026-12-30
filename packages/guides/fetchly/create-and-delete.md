---
title: How to test create, read and delete
description: Test the life of a record through an API: create it, read it back, delete it, and check that it is gone. With complete code that you can run.
---
One test that creates its own data and removes it again doesn’t depend on what is in the database.

## Write the test

1. **Create** the record and stop if that failed. [[`EnsureSuccess` // `ensure_success` // `ensureSuccess` // `ensureSuccess`]] ends the test at once, because nothing after it could work.
2. **Read** it back, and compare it with what was created.
3. **Delete** it.
4. Read it again, and check that the answer is now 404.

<!-- example:create-and-delete -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

<!-- only:csharp,typescript,java -->
The todo that the API returns is an ordinary type:

<!-- example:todo -->
<!-- end -->

<!-- only:python -->
The todo that the API returns is an ordinary dictionary.
<!-- end -->

The checks come from [Softly](https://softly.o0lp.com). Your own assertions work the same.

## Good to know

- `{id}` in the route is filled in and escaped. An empty id is refused, so a bug in the test can’t delete the whole list.
- A 404 is an answer, not an error. That is why the last step can check it.
- [[Dispose each response with `using`. // The whole body is read already, so there is nothing to close. // The whole body is read already, so there is nothing to close. // The whole body is read already, so there is nothing to close.]]
- If a check in the middle can end the test, delete the record in your teardown instead.
