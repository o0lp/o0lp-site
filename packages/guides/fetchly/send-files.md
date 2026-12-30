---
title: How to test uploads and downloads
description: Upload a file with form fields through an API, download it again, and check that name and content are exactly the same.
---
The best test of a file is a round trip: send it, get it back, and compare every byte.

## Send a file

1. Add the form fields with [[`WithFormField` // `form` // `form` // `form`]] and the file with [[`WithFile` // `files` // `files` // `file`]].
2. Stop if the upload failed.
3. Check what the server received. This API answers with the name, the type and a checksum of each file, and stores nothing.

<!-- example:send-files -->

The example uses the free API of [Testers Playground](https://testersplayground.com/api-docs), which is made for this, so you can run it as it is. [[`Practice` // `practice.py` // `practice.ts` // `Practice`]] holds its address. Put the address of your own API there later:

<!-- example:practice -->

To send a real file, [[read it with `File.ReadAllBytes("invoice.pdf")` // read it with `Path("invoice.pdf").read_bytes()` // read it with `readFile("invoice.pdf")` // give its path: `it.file("file", Path.of("invoice.pdf"))`]].

## Download a file

Read it with [[`ReadBytes` // `body` // `body` // `body()`]]. [[`Content` // `text` // `text` // `text()`]] is text, and would damage a picture or a PDF.

<!-- example:download-file -->

If your API keeps what you upload, download the same file again and compare it with what you sent.

## Good to know

- Don’t set the `Content-Type` header yourself. Fetchly does it, because it has to name the border between the parts.
- The whole file is kept in memory. [[For very large files, use [the low-level request](/docs/api-reference). // For very large files, use an HTTP client that can stream. // For very large files, use an HTTP client that can stream. // For very large files, use an HTTP client that can stream.]]
- Test what the server must refuse too: an empty file, a file that is too large, and the wrong type.
