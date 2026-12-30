# What is stored, and who gets it

`privacy.json` lists what these sites store about people, and who gets it. The tests keep it in step with the code, so that nothing new is stored or sent without a word in the [privacy policy](https://o0lp.com/privacy).

```shell
node privacy/privacy.mjs check            # something stored or an outside address that the list doesn't have. npm test runs it.
node privacy/privacy.mjs policy [file]    # the privacy policy still says what the list relies on. Needs the internet, or a file.
node privacy/privacy.mjs list             # the whole list for a person to read
```

Other projects have the same `privacy.mjs`, so change it in all of them together.

**What it can't do.** It compares lists, and finds no mistake in the server's code. It doesn't see what is inside a saved text, what a library does beyond its page, or an address that comes from a setting. It doesn't replace a lawyer, and doesn't make anybody safe from a claim.

## The list

`privacy.json` says what to read, and has a line for everything found there:

| Part | What it holds |
|---|---|
| `read` | Files with tables (`database`), Cloudflare's settings (`stores`), `code`, `libraries` (a `package.json`, Xcode project or `Package.swift`) and Apple's privacy files (`apple`). A pattern with `!` in front leaves files out. |
| `tables` | Every table with `why`, when it is deleted (`gone`), and what each column holds. Write `with the account` when deleting the account deletes it. |
| `hosts` | Every address that gets something, with `why` and what it `gets` |
| `named` | Addresses that are only a link or a name. Nothing goes there before a person taps. |
| `libraries` | Every library in the app, and Apple's own parts that reach health, places, photos or iCloud. `"gets": "nothing"` when nobody outside gets anything. |
| `stores` | Every database and other store of the server |
| `together` | Files that put an address together from parts, with where it can lead |

- **`policy`** is a sentence of the privacy policy, word for word, that tells people about it. Choose one that can only be about this app: a sentence about another one would pass too. When the policy changes, `policy` fails until both fit again.
- **`apple`** names the kinds of data in Apple's `PrivacyInfo.xcprivacy`, such as `UserID`. Together they have to be the same as in the files, and the answers for the store have to name them. A library with a privacy file of its own, such as AdMob, gets `[]`.
- **A column that sounds like a person**, such as `email`, `name` or `lat`, needs `{ "what": …, "allowed": … }` with the reason why it may be kept. The first question is always whether it can be left out.

## What else belongs to it

- **Deletion.** The test of deleting an account asks the database which tables it has, makes sure that each one with `with the account` had a row before, and that none is left. A fixed list in the test misses the next table.
- **Known holes in libraries.** `npm audit --omit=dev --audit-level=high` in the workflow of every pull request. It takes seconds.
