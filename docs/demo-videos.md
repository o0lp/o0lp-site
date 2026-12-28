# Demo videos of the desktop apps

The start pages of Fetchly App and Construction Estimator show short demos of the real app. The owner asked for them on 2026-12-28: a site like that of a SaaS product, with video demos.

## Film them again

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

## Put one on a page

```html
<!-- demo:tour autoplay label="What happens in the video, for people who can't see it" play="Watch the demo" -->
```

`scripts/demo.mjs` turns this into a video, a play button and a button for each chapter. The page also needs `<script type="module" src="/shared/demo.js"></script>`, and the site its own styles for `.demo`.

## Rules

- The label says what happens and how it ends. The videos have no sound, so this and the chapters are the alternative for people who can't see them.
- Only the first demo starts by itself: once, without sound, and only while it is in view. It doesn't on a phone, with reduced motion or with data saving.
- Show only what the released app can do, with made-up data that is called made-up.
- Keep a demo under a minute and each file under 6 MB. The tests check the size.
- Cloudflare's static files answer a request for a part of a file with the whole file (checked on 2026-12-28), and Safari plays no video from such a server. That is why `shared/demo.js` fetches a video as a whole and plays it from memory. Never point a `<video>` straight at a file here.
- Apple's browsers, which include Chrome on an iPhone, read nothing of a video before `play()`. Waiting for its length first hung there forever (2026-12-28). `tests/apple.spec.js` plays every demo in Safari's engine and `scripts/iphone-check.mjs` on a simulated iPhone, both on a Mac in the "Videos on an iPhone" workflow. Start it by hand when a video or its player changes, or run both on a Mac. Those browsers get the H.264 files.
