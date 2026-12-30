---
title: How to test the errors of an API
description: Send wrong data to an API on purpose and check the status and the error message, for one case or for a whole list of them.
---
An API should refuse wrong data and say why. Fetchly returns an answer such as 400 or 404 like any other, so you can check it without catching anything.

## Check one error

1. Send the wrong data[[ with `ExecuteAsync()`, without a type. An error rarely has the shape of the thing that you asked for. // . // . // .]]
2. Check the status.
3. Read the body with [[`ReadJson` into a type for errors // `json()` // `json` as a type for errors // `json` into a type for errors]], and check what it says.

<!-- example:check-errors -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

[[`ReadJson` reads the body whatever the status is. `ExecuteAsync<T>()` leaves `Data` empty for most errors. // `json()` reads the body whatever the status is. `data()` returns `None` for most errors. // `json` reads the body whatever the status is. `data` returns `undefined` for most errors. // `json` reads the body whatever the status is. `data` returns an empty `Optional` for most errors.]]

## Check many wrong bodies

Write the bodies as text. You can then also send what your own code would never produce:

<!-- example:check-many-errors -->

## Cases that are worth a test

- A required field is missing, empty, too long or of the wrong type.
- The record doesn’t exist, or belongs to somebody else.
- Nobody is signed in, or the user may not do this.
- The same thing is sent twice.
