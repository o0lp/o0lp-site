---
title: How to test uploads and downloads
description: Upload a file with form fields through an API, download it again, and check that name and content are exactly the same.
---
The best test of a file is a round trip: send it, get it back, and compare every byte.

## Send a file and get it back

1. Add the form fields with `WithFormField` and the file with `WithFile`.
2. Stop if the upload failed.
3. Download the file, and read it with `ReadBytes`. `Content` is text, and would damage a picture or a PDF.
4. Compare the bytes.

<!-- example:send-files -->

To send a real file, read it with `File.ReadAllBytes("invoice.pdf")`.

## Good to know

- Don’t set the `Content-Type` header yourself. Fetchly does it, because it has to name the border between the parts.
- The whole file is kept in memory. For very large files, use [the low-level request](/docs/api-reference).
- Test what the server must refuse too: an empty file, a file that is too large, and the wrong type.
