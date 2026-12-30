---
title: How to run API tests in parallel
description: Share one HTTP client between all API tests, run them at the same time, and avoid the shared data that makes them fail at random.
---
API tests mostly wait, so running them at the same time saves a lot of time. They can share one client, as long as nothing in it changes.

## Share one client

1. [[Open the client once before all tests // Make the client once, in a file of its own // Make the client once, in a file of its own // Make the client once, in a class of its own]], with your address and time limit.
2. [[Close it after all tests. // Import it in each test. // Import it in each test. // Use it in each test.]]
3. [[Set it as the `Client` of each request. Then `Route` alone is enough. // Call it with the end of the address, because it knows the rest. // Call it with the end of the address, because it knows the rest. // Call it with the end of the address, because it knows the rest.]]

<!-- example:share-client -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

<!-- only:java -->
The tests of it:

<!-- example:share-client-tests -->
<!-- end -->

[[Without a client of your own, Fetchly uses a shared one that is safe in parallel too. // Without a client of your own, `fetchly.get` works too, also in parallel. // Without a client of your own, the function `get` works too, also in parallel. // `new Client()` without an address works too, also in parallel.]] You then need the full address in each request.

## Keep the tests apart

- [[**Make a new request in each test.** Don’t change one that another test is using. // **Don’t change the client.** Give a test that needs other settings a client of its own. // **Don’t change the client.** Give a test that needs other settings a client of its own. // **Give a test that needs other settings a client of its own.** A client never changes.]]
- **Put tokens on the request**, with [[`WithBearerToken` // `headers` // `headers` // `header`]]. A token in the shared client counts for all tests.
- **Create your own data** in each test, with a name that no other test uses.
- **Don’t count everything.** Another test may add a record in the meantime.

## If tests now fail at random

Run the failing test alone. If it passes, it shares something with another one. Most often this is a user, a record or a setting on the server.
