// Films the demos of the packages: real tests, run for real, in a drawn editor and terminal. See docs/demo-videos.md.
//   node demos/film.mjs softly [--draft] [--out folder] [--page file] [--packages folder-with-nupkg --version 1.2.0]
import { execFile, spawn } from 'node:child_process';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { chromium } from '@playwright/test';
import hljs from 'highlight.js/lib/core';
import { marked } from 'marked';
import { demo as player } from '../scripts/demo.mjs';
import csharp from 'highlight.js/lib/languages/csharp';

hljs.registerLanguage('csharp', csharp);
const run = promisify(execFile);
const FPS = 30;
const { values, positionals: [name] } = parseArgs({ allowPositionals: true, options: { draft: { type: 'boolean' }, out: { type: 'string' }, packages: { type: 'string' }, version: { type: 'string' }, page: { type: 'string' } } });
const here = import.meta.dirname;
const root = join(here, '..');
const demo = (await import(`./${name}/film.mjs`)).default;
const out = values.out ?? join(root, 'sites', name, 'video');
const work = join(tmpdir(), 'package-demos', name);
const chrome = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Runs one version of the test in a new project, with the packages from nuget.org or from a folder. */
async function runTest(step) {
  const folder = join(work, step);
  await rm(folder, { recursive: true, force: true });
  await mkdir(join(folder, 'pictures'), { recursive: true });
  for (const file of await readdir(join(here, name))) if (/^[A-Z].*\.cs$/.test(file)) await copyFile(join(here, name, file), join(folder, file));
  await copyFile(join(here, name, `${step}.cs`), join(folder, demo.file));
  await copyFile(join(here, 'Demo.csproj'), join(folder, 'Demo.csproj'));
  if (values.packages) {
    await writeFile(join(folder, 'NuGet.config'), `<configuration><config><add key="globalPackagesFolder" value="${join(work, 'packages')}" /></config><packageSources><add key="built" value="${values.packages}" /></packageSources></configuration>`);
  }
  const options = { cwd: folder, maxBuffer: 1e8, env: { ...process.env, DOTNET_NOLOGO: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1', DEMO_PICTURES: join(folder, 'pictures'), DEMO_CHROMIUM: chrome ?? chromium.executablePath() } };
  for (const id of demo.packages) await run('dotnet', ['add', 'package', id, ...(values.version && !id.includes('Playwright') ? ['--version', values.version] : [])], options);
  await run('dotnet', ['build'], options);
  // A failed test ends with exit code 1. That is what some demos show.
  const { stdout } = await run('dotnet', ['test', '--no-build'], options).catch((failed) => failed);
  if (!/^(Passed|Failed)! /m.test(stdout)) throw new Error(`${name}/${step}.cs did not run:\n${stdout}`);
  const pictures = await Promise.all((await readdir(join(folder, 'pictures'))).sort().map(async (file) => `data:image/png;base64,${await readFile(join(folder, 'pictures', file), 'base64')}`));
  return { text: stdout.replaceAll(folder + '/', '').replaceAll('\r', ''), pictures };
}

/** Leaves out what the build and the test runner print around the result, and the stack trace. Nothing is reworded. */
function tidy(text) {
  const lines = [];
  let skipping = false;
  for (const line of text.split('\n')) {
    if (/^ {2}(Failed|Passed) \S/.test(line) || /^(Failed|Passed)! /.test(line)) skipping = false;
    if (/^ {2}(Stack Trace|Standard Output Messages):/.test(line)) skipping = true;
    if (skipping || /^(Test run for|VSTest version|VSTEST_|Starting test|A total of| {2}Determining| {2}Restored| {2}Demo ->)/.test(line)) continue;
    if (!line.trim() && !lines.at(-1)?.trim()) continue;
    lines.push(line.replace(/\bTearDown : /, '').replace(/ - Demo\.dll.*/, ''));
  }
  return lines.join('\n').trim().split('\n');
}

const steps = (await readdir(join(here, name))).filter((file) => /^\d+\.cs$/.test(file)).map((file) => file.slice(0, -3)).sort();
const code = Object.fromEntries(await Promise.all(steps.map(async (step) => [step, (await readFile(join(here, name, `${step}.cs`), 'utf8')).trimEnd()])));
const results = Object.fromEntries(await Promise.all(steps.map(async (step) => [step, await runTest(step)])));
for (const step of steps) console.log(`--- ${name} ${step}\n${tidy(results[step].text).join('\n')}`);

// The two cameras: the wide one for computers and the square one for phones.
const browser = await chromium.launch({ executablePath: chrome });
const fonts = (await Promise.all(Object.entries(demo.theme.fonts).map(async ([font, file]) => {
  const [family, weight = '400'] = font.split(':');
  return `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url(data:font/woff2;base64,${await readFile(join(root, file), 'base64')}); }`;
}))).join('\n');
const colors = Object.entries(demo.theme.colors).map(([key, value]) => `--${key}: ${value};`).join(' ');
const stage = (await readFile(join(here, 'stage.html'), 'utf8')).replace('<style>', `<style>\n${fonts}\n:root { ${colors} }`);
await mkdir(out, { recursive: true });
const cameras = await Promise.all([['tour', 960, 600], ['tour-phone', 480, 480]].map(async ([file, width, height]) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: values.draft ? 1 : 5 / 3 });
  await page.setContent(stage);
  await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
  const film = join(work, `${file}.mkv`);
  const encoder = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-vf', 'scale=out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', film], { stdio: ['pipe', 'inherit', 'inherit'] });
  return { file, page, film, encoder, done: new Promise((resolve, reject) => { encoder.on('close', (exit) => (exit ? reject(new Error(`ffmpeg stopped with ${exit}`)) : resolve())); }), last: undefined };
}));

const now = { caption: '', captionIn: 0, clock: '', file: demo.file, code: '', codeLine: 0, codeMarks: [], output: '', outputLine: 0, outputMarks: [], split: 0, phoneSplit: 0, browser: 0, picture: '', pictureTop: 0, address: '' };
const chapters = [];
let frames = 0;
let text = '';
let printed = [];

async function frame() {
  await Promise.all(cameras.map(async (camera) => {
    const moment = JSON.stringify(now);
    if (moment !== camera.moment || camera.moves) {
      camera.moves = await camera.page.evaluate((state) => window.draw(state), now);
      if (moment !== camera.moment && now.picture) await camera.page.evaluate(() => document.querySelector('#browser img').decode());
      camera.last = await camera.page.screenshot({ type: 'jpeg', quality: 96 });
      camera.moment = moment;
    }
    if (!camera.encoder.stdin.write(camera.last)) await new Promise((resolve) => { camera.encoder.stdin.once('drain', resolve); });
  }));
  frames++;
}

/** Draws code as lines. Each indent shows at half its width, so that more fits. */
function drawCode(selection, caret) {
  const [from, to] = selection ?? [caret, caret];
  // Marks that highlight.js leaves alone, put where the caret or the selection is.
  const marked = caret === undefined ? text : `${text.slice(0, from)}\u0001${text.slice(from, to)}\u0002${text.slice(to)}`;
  let picking = false;
  let open = [];
  now.code = hljs.highlight(marked, { language: 'csharp', ignoreIllegals: true }).value.split('\n').map((line) => {
    let html = open.join('') + line;
    for (const [tag] of line.matchAll(/<span[^>]*>|<\/span>/g)) if (tag === '</span>') open.pop(); else open.push(tag);
    html += '</span>'.repeat(open.length);
    if (picking) html = `<span class="picked">${html}`;
    html = html.replace('\u0001', () => { picking = true; return selection ? '<span class="picked">' : ''; }).replace('\u0002', () => { picking = false; return selection ? '</span>' : '<span class="caret"></span>'; });
    if (picking && selection) html += '</span>';
    return `<div class="line">${html.replace(/^((?:<span class="picked">)?)( +)/, (_, before, spaces) => `${before}<span class="indent" style="width:${spaces.length / 2}ch">${spaces}</span>`)}</div>`;
  }).join('');
  if (caret !== undefined) now.codeLine = text.slice(0, to).split('\n').length - 1;
}

function drawOutput(typed) {
  const kind = (line) => (/^\$ /.test(line) ? 'prompt' : /^\s*(Failed|\[FAIL\])/.test(line) ? 'bad' : /^\s*(Passed|\[PASS\])/.test(line) ? 'ok' : /^… /.test(line) ? 'quiet' : '');
  now.output = printed.map((line, index) => `<div class="line"><span class="${kind(line)}">${escape(line).replace(/(\d) s$/, '$1&nbsp;s')}</span>${typed && index === printed.length - 1 ? '<span class="caret"></span>' : ''}</div>`).join('');
  now.outputLine = printed.length - 1;
}

const film = {
  results: Object.fromEntries(steps.map((step) => [step, { ...results[step], lines: tidy(results[step].text), seconds: Number(results[step].text.match(/Duration: (\d+) s\b/)?.[1] ?? 0) }])),
  async hold(seconds) { for (let left = Math.round(seconds * FPS); left > 0; left--) await frame(); },
  /** Moves numbers of the picture, such as { split: 0.5 }, softly. */
  async move(goals, seconds = 0.7) {
    const start = Object.fromEntries(Object.keys(goals).map((key) => [key, now[key]]));
    const count = Math.round(seconds * FPS);
    for (let step = 1; step <= count; step++) {
      const part = (step / count) ** 2 * (3 - 2 * (step / count));
      for (const [key, goal] of Object.entries(goals)) now[key] = start[key] + (goal - start[key]) * part;
      await frame();
    }
  },
  async say(caption) {
    if (now.caption) await film.move({ captionIn: 0 }, 0.15);
    now.caption = caption;
    await film.move({ captionIn: 1 }, 0.25);
  },
  chapter(title) { chapters.push({ at: Math.round(frames / FPS * 10) / 10, title }); },
  /** Shows code that is there already. */
  open(step) { text = code[step]; drawCode(); },
  /** Edits the code until it is what the next step holds: selects what goes away and types what comes. */
  async type(step, speed = 2) {
    const goal = code[step];
    for (const [from, removed, added] of changes(text, goal)) {
      if (removed) {
        drawCode([from, from + removed.length], from);
        await film.hold(0.35);
        text = text.slice(0, from) + text.slice(from + removed.length);
      }
      const rest = text.slice(from);
      const before = text.slice(0, from);
      for (let at = 0; at < added.length;) {
        for (let keys = 0; keys < speed && at < added.length; keys++) {
          at++;
          if (added[at - 1] === '\n') while (added[at] === ' ') at++; // An editor indents by itself.
        }
        text = before + added.slice(0, at) + rest;
        drawCode(undefined, from + at);
        await frame();
      }
      await film.hold(0.15);
    }
    if (text !== goal) throw new Error(`The film typed something else than ${step}.cs.`);
    drawCode();
  },
  /** Types a command in an empty terminal. */
  async command(line) {
    printed = ['$ '];
    now.outputMarks = [];
    for (const key of line) { printed[0] += key; drawOutput(true); await frame(); if (/[\s-]/.test(key)) await frame(); }
    await film.hold(0.3);
    printed.push('');
    drawOutput(false);
  },
  /** Counts the seconds that the test really took. A faster count says so. */
  async clock(seconds, speed = 1) {
    for (let passed = 0; passed < seconds; passed += speed / FPS) {
      now.clock = `${passed.toFixed(1)} s${speed > 1 ? ` <small>${speed}× speed</small>` : ''}`;
      await frame();
    }
    now.clock = `${seconds.toFixed(1)} s`;
  },
  hideClock() { now.clock = ''; },
  async print(lines, perFrame = 1) {
    for (let at = 0; at < lines.length; at += perFrame) { printed.push(...lines.slice(at, at + perFrame)); drawOutput(false); await frame(); }
  },
  /** Marks the lines with a text in the code and in the output, up to the line with another text. */
  mark({ code: inCode = [], output = [], as = 'look' }) {
    const find = (lines, [first, last = first]) => {
      const from = lines.findIndex((line) => line.includes(first));
      const to = lines.findIndex((line, index) => index >= from && line.includes(last));
      if (from < 0 || to < 0) throw new Error(`"${first}" to "${last}" is not in:\n${lines.join('\n')}`);
      return [from, to, as];
    };
    now.codeMarks = inCode.length ? [find(text.split('\n'), inCode)] : [];
    now.outputMarks = output.length ? [find(printed, output)] : [];
  },
  show(picture, address = now.address) { Object.assign(now, { picture, pictureTop: 0, address }); },
  /** Pastes the bug report of a failed test in a drawn bug tracker and scrolls through it. The report is what the test printed. */
  async paste(lines) {
    const start = lines.findIndex((line) => /^\s*# /.test(line));
    const end = lines.findIndex((line, index) => index > start && /^(=====|Failed! )/.test(line));
    const page = await browser.newPage({ viewport: { width: 460, height: 100 }, deviceScaleFactor: 2 });
    await page.setContent(`<style>
      body { margin: 0; padding: 18px 20px; font: 14px/1.45 system-ui, sans-serif; color: #1f2328; background: #fff; overflow-wrap: anywhere; }
      h1 { font-size: 19px; line-height: 1.3; margin: 0 0 12px; } h2 { font-size: 15.5px; margin: 18px 0 6px; padding-bottom: 4px; border-bottom: 1px solid #d5d9de; } p, ul, ol { margin: 6px 0; } ul, ol { padding-left: 22px; }
      code { font: 12px ui-monospace, monospace; background: #eceef1; border-radius: 4px; padding: 1px 4px; } pre { margin: 8px 0; padding: 10px 12px; background: #f1f3f5; border-radius: 6px; line-height: 1.5; white-space: pre-wrap; } pre code { padding: 0; background: none; }
    </style>${marked.parse(lines.slice(start, end).join('\n').trim())}`);
    film.show(`data:image/png;base64,${await page.screenshot({ fullPage: true }).then((png) => png.toString('base64'))}`, 'New bug');
    await page.close();
    now.pictureTop = 0;
    await film.move({ browser: 1 });
    await film.hold(1.4);
    await film.move({ pictureTop: 1 }, 2.4);
  },
  /** Keeps this moment as the picture that is there before the video plays. */
  async poster() {
    do await frame(); while (cameras.some((camera) => camera.moves)); // Until both have scrolled to what is marked.
    for (const camera of cameras) {
      const png = join(work, `${camera.file}.png`);
      await camera.page.screenshot({ path: png });
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-quality', '86', join(out, `${camera.file}.webp`)]);
    }
  },
};

/** The parts that differ between two texts, line by line, from the top. Positions fit the text after the earlier changes. */
function changes(before, after) {
  const [a, b] = [before ? before.split('\n') : [], after.split('\n')];
  const common = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  const found = [];
  let [i, j, at] = [0, 0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { at += a[i].length + 1; i++; j++; continue; }
    const [fromA, fromB] = [i, j];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (j >= b.length || (i < a.length && common[i + 1][j] >= common[i][j + 1])) i++; else j++;
    }
    const join = (lines, last) => lines.map((line, index) => line + (last && index === lines.length - 1 ? '' : '\n')).join('');
    let [removed, added] = [join(a.slice(fromA, i), i === a.length), join(b.slice(fromB, j), j === b.length)];
    const length = added.length;
    let same = 0;
    while (same < removed.length && same < added.length && removed[same] === added[same]) same++;
    [removed, added] = [removed.slice(same), added.slice(same)];
    let end = 0;
    while (end < removed.length && end < added.length && removed.at(-1 - end) === added.at(-1 - end)) end++;
    found.push([at + same, removed.slice(0, removed.length - end), added.slice(0, added.length - end)]);
    at += length;
  }
  return found;
}

await demo.play(film);
await browser.close();
for (const camera of cameras) camera.encoder.stdin.end();
await Promise.all(cameras.map((camera) => camera.done));
await writeFile(join(out, 'tour.json'), JSON.stringify({ seconds: Math.round(frames / FPS * 10) / 10, chapters }));
// The framework's site has another build, so its page gets the finished HTML between two comments.
if (values.page) {
  const page = await readFile(values.page, 'utf8');
  const [before, after] = [page.indexOf('<!-- demo:start -->'), page.indexOf('<!-- demo:end -->')];
  if (before < 0 || after < before) throw new Error(`${values.page} needs <!-- demo:start --> and <!-- demo:end -->.`);
  const html = player('tour', { seconds: frames / FPS, chapters }, { label: demo.label, autoplay: true }).replace(/^\s+/gm, '');
  await writeFile(values.page, `${page.slice(0, before)}<!-- demo:start -->\n${html}\n${page.slice(after)}`);
}
await Promise.all(cameras.flatMap(({ file, film: source }) => (values.draft
  ? [run('ffmpeg', ['-y', '-loglevel', 'error', '-i', source, '-c', 'copy', join(out, `${file}.draft.mkv`)])]
  : [
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', source, '-pix_fmt', 'yuv420p', '-c:v', 'libsvtav1', '-preset', '6', '-crf', '36', '-g', '150', join(out, `${file}.webm`)]),
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', source, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '24', '-g', '150', '-movflags', '+faststart', join(out, `${file}.mp4`)]),
  ])));
console.log(`${name}: ${(frames / FPS).toFixed(1)} s in ${out}`);
