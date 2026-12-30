---
title: How to compare objects and ignore fields
description: Compare two objects field by field in a test, leave out ids and dates, compare only a part, and read a report that names each difference.
---
Softly compares two objects by what they hold. They can be different instances, and even different types, as long as their fields match.

These examples use an order:

<!-- example:order -->

## Compare the whole object

1. Build the object that you expect.
2. Compare the real one with it.

<!-- example:compare-objects -->

When something differs, the report shows both objects, and then only what is different:

<!-- output:compare-objects -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

## Leave out fields

Name the fields that change in every run, such as an id or the time of creation. Case doesn’t matter, and nested fields with that name are skipped too.

<!-- example:compare-ignoring -->

## Compare only a part

Put the fields that you care about in a small object:

<!-- example:compare-part -->

## Check that it is the same instance

Comparing by content says nothing about identity. To check that two variables point to one object:

<!-- example:compare-same -->

## Good to know

- [[Objects are compared as JSON. A private field isn’t compared, and a name that you changed with a JSON attribute counts under its new name. // Dictionaries, dataclasses and other objects are compared by their fields. // Only the properties of the object itself count, and not its methods. // Records and other objects are compared by their fields, so they need no `equals`.]]
- [[A field that is `null` counts as missing. // A field that is `None` isn’t the same as one that is missing. // A property that is `undefined` counts as missing. One that is `null` doesn’t. // A field that is `null` isn’t the same as one that is missing.]]
- The order of a list matters. To ignore it, [check the list by itself](check-lists.md).
