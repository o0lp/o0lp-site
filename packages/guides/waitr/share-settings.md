---
title: How to set your waiting times in one place
description: Keep all time limits of a test project in one class with clear names, and give a slow build server more time without changing the tests.
---
When each test has its own numbers, nobody dares to change them. Two or three kinds of waits are enough for most projects.

## Name your waits

<!-- example:share-settings -->

A test then says what it waits for, and not for how long:

<!-- example:use-settings -->

## Give a slow computer more time

Set the variable where the tests are slow, such as on the build server:

```shell
WAIT_FACTOR=3 dotnet test
```

Only a failing wait takes longer. A passing one still ends as soon as it can.

## Good to know

One `Waiter` can be used by several tests at the same time. A wait reads the settings when it starts, so don’t change the description of a shared one. Make a new one, as above.
