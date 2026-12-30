---
title: How to test a list with several pages
description: Read every page of an API list, and check that no item is missing or there twice. The test ends even when the API never stops.
---
Lists with pages often lose or repeat an item where one page ends and the next begins. Read all of them to find out.

## Read every page

1. Start at the first page and collect what matters, such as the ids.
2. Go on while the API names a next page.
3. Give the loop a limit. If the API always names another page, the test fails instead of running forever.
4. Check the count, that nothing is there twice, and the order.

<!-- example:read-pages -->

## Good to know

- `WithQuery` escapes the value. Pass it as you mean it, such as `a&b`.
- The count only holds when nobody else adds data. Filter the list to the data of this test, or check that your own records are in it.
- Try page 0, a page after the last one, and a page size of zero as well.
