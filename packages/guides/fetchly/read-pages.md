---
title: How to test a list with several pages
description: Read every page of an API list, and check that no item is missing or there twice. The test ends even when the API never stops.
---
Lists with pages often lose or repeat an item where one page ends and the next begins. Read all of them to find out.

## Read every page

1. Start at the first page and collect what matters, such as the ids.
2. Go on to the last page. This API says in each answer how many there are.
3. Give the loop a limit. If the number of pages is wrong, the test fails instead of running forever.
4. Check the count, that nothing is there twice, and the order.

<!-- example:read-pages -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

## Good to know

- [[`WithQuery` // `query` // `query` // `query`]] escapes the value. Pass it as you mean it, such as `a&b`.
- The count only holds when nobody else adds data. Here, the header `X-Sandbox-Id` gives the test data of its own. With other APIs, filter the list to the data of this test, or check that your own records are in it.
- Try page 0, a page after the last one, and a page size of zero as well.
