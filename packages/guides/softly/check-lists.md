---
title: How to check lists and dictionaries
description: Check the count, order, duplicates and every item of a list, or the keys and values of a dictionary, with one clear report in your test.
---
Choose the check that says what you mean. The report then says what was wrong, not only that two lists differ.

## Check a list

<!-- example:check-lists -->

| To check that | Use |
|---|---|
| both lists are the same, in this order | [[`SequenceEquals` // `is_equal_to` // `isEqualTo` // `isEqualTo`]] |
| both have the same items, in any order | [[`HasSameItemsAs` // `has_same_items_as` // `hasSameItemsAs` // `hasSameItemsAs`]] |
| these items are in it, and maybe more | [[`ContainsAll` // `contains_all` // `containsAll` // `containsAll`]] |
| no item is there twice | [[`HasNoDuplicates` // `has_no_duplicates` // `hasNoDuplicates` // `hasNoDuplicates`]] |

A failed check says what was wrong:

<!-- output:check-lists -->

<!-- only:csharp -->
The whole [bug report](/docs/bug-reports) also has the steps and the environment.
<!-- end -->

## Check something about every item

1. Check that the list isn’t empty. “Every item” is also true of an empty list, so a broken search would pass.
2. Say what must be true of every item, or of none.

<!-- example:check-every-item -->

## Check each item by itself

A loop works well with soft assertions, because the first bad item doesn’t end it. Put the item in the message, so that you can tell them apart:

<!-- example:check-each-item -->

## Check a dictionary

<!-- example:check-dictionary -->
