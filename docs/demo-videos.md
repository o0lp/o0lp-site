# Demo videos of the apps and packages

The start pages of Fetchly App and Bidcarver show short demos of the real app. The owner asked for them on 2026-12-28: a site like that of a SaaS product, with video demos. On 2026-12-30 the owner asked for the same on the sites of Softly, Fetchly, Waitr and Softly.Automation. Their films are made [in another way](#film-the-packages).

## Film the apps

Each app films its own demos. A test uses the real window with a mouse and a keyboard, and `DemoRecorder` makes the files. Do it again when a demo shows something that changed. You need the .NET 10 SDK and ffmpeg with `libx264` and `libsvtav1`. In the repository of the app:

```shell
FETCHLY_DEMO_VIDEOS=/tmp/demos dotnet test tests/Fetchly.App.Desktop.Tests -c Release --filter DemoVideos
ESTIMATOR_DEMO_VIDEOS=/tmp/demos dotnet test tests/ConstructionEstimator.Desktop.Tests -c Release --filter DemoVideos
```

Add `DEMO_DRAFT=1` for small copies in less than a minute. Then copy the files to `sites/<app>/video/`. Each demo has seven:

| File | What it is |
|---|---|
| `tour.webm`, `tour.mp4` | The whole window, 1600 × 1000 |
| `tour-phone.webm`, `tour-phone.mp4` | A square close-up for phones, where the whole window would be too small to read |
| `tour.webp`, `tour-phone.webp` | The picture before it plays |
| `tour.json` | Its length and the times of its chapters |

`flow` of Fetchly App, at the top of its start page, goes on after the app: it records a real browser, and ends with a real run of GitHub Actions in which one test fails on purpose. The steps are in `CONTRIBUTING.md` of the app: the code that the film saves is pushed to a branch of a public repository, and the script `demo-pipeline.mjs` there gets the finished run. That script leaves lines of the log out and never changes one, and the film and the page say that the log is shortened.

## Film the packages

A package has no window to film. `demos/film.mjs` here runs real tests with the packages from nuget.org, and films them in a drawn editor and terminal with the colors and type of the site. You need the .NET 10 SDK, ffmpeg as above, and the network, because the tests call Testers Playground. Each takes about two minutes, or half a minute with `--draft`:

```shell
node demos/film.mjs softly     # also fetchly and waitr
node demos/film.mjs automation-framework --out ../automation-framework/website/video --page ../automation-framework/website/index.md
```

In `demos/<name>/`:

- `1.cs`, `2.cs` and so on are the versions of the test. The film types from one to the next, and stops when it would show something else than what ran.
- Other `.cs` files are what the test uses, such as a client for the practice site. Test [Testers Playground](https://testersplayground.com/) and not a made-up program: the owner asked for this on 2026-12-29.
- `film.mjs` has the story: captions, chapters, what is marked, and the theme.

Film them again after each release that changes what a test prints. To film a version before its release, give a folder with its packages: `--packages ../softly/artifacts --version 1.2.0`. Put that film online together with the release, because the sites describe the released version.

The terminal shows the real output of `dotnet test`. It leaves out the lines of the build and the test runner, the stack trace and a second copy of the output, and says how many headers it left out. `film.paste()` shows the bug report of a failed test as a bug tracker would: the same text, with its Markdown drawn. Never reword or add a line, and say on the page that the output is shortened. Code shows with half its indent, so that it fits.

## Put one on a page

```html
<!-- demo:tour autoplay label="What happens in the video, for people who can't see it" play="Watch the demo" -->
```

`scripts/demo.mjs` turns this into a video, a play button and a button for each chapter. The page also needs `<script type="module" src="/shared/demo.js"></script>`, and the site its own styles for `.demo`. The package sites share theirs in `packages/docs.css`. The site of Softly.Automation has another build, so `--page` writes the finished HTML into its page, and `website/template/public/demo.js` there is a copy of `shared/demo.js`: change both.

## Rules

- The label says what happens and how it ends. The videos have no sound, so this and the chapters are the alternative for people who can't see them.
- Only the first demo starts by itself: once, without sound, and only while it is in view. It doesn't on a phone, with reduced motion or with data saving.
- Show only what the released app can do, with made-up data that is called made-up.
- Keep a demo under a minute, or a little over for a whole flow with chapters, and each file under 6 MB. The tests check the size.
- Cloudflare's static files answer a request for a part of a file with the whole file (checked on 2026-12-28), and Safari plays no video from such a server. That is why `shared/demo.js` fetches a video as a whole and plays it from memory. Never point a `<video>` straight at a file here.
- Apple's browsers, which include Chrome on an iPhone, read nothing of a video before `play()`. Waiting for its length first hung there forever (2026-12-28). `tests/apple.spec.js` plays every demo in Safari's engine and `scripts/iphone-check.mjs` on a simulated iPhone, both on a Mac in the "Videos on an iPhone" workflow. Start it by hand when a video or its player changes, or run both on a Mac. Those browsers get the H.264 files.
