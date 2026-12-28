// Turns <!-- demo:name label="What the video shows" --> into a video with a play button and its chapters.
// The files are in the site's video/ folder. The app's own repository films them: see docs/demo-videos.md.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

export function demo(name, { seconds, chapters }, { label, play = 'Watch the demo', autoplay = false, eager = autoplay }) {
  const source = (file, type, small) => `<source src="/video/${file}" type="${type}"${small ? ' media="(max-width: 620px)"' : ''}>`;
  const [av1, h264] = ['video/webm; codecs=av01.0.08M.08', 'video/mp4'];
  return `<div class="demo" data-demo="${name}"${autoplay ? ' data-autoplay' : ''} data-testid="demo-${name}">
            <div class="demo-screen">
              <video controls muted playsinline preload="none" width="1600" height="1000"${eager ? ` poster="/video/${name}.webp"` : ''} aria-label="${label}" data-testid="demo-${name}-video">${source(`${name}-phone.webm`, av1, true)}${source(`${name}-phone.mp4`, h264, true)}${source(`${name}.webm`, av1)}${source(`${name}.mp4`, h264)}</video>
              <button type="button" class="demo-play" data-play hidden data-testid="demo-${name}-play"><span>${play}</span> <small>${clock(seconds)}</small></button>
            </div>
            <ol class="demo-chapters">${chapters.map(({ at, title }, index) => `<li><button type="button" data-at="${at}" data-testid="demo-${name}-chapter-${index + 1}">${title}</button></li>`).join('')}</ol>
          </div>`;
}

export async function fillDemos(html, folder) {
  for (const [comment, name, options] of html.matchAll(/<!-- demo:([\w-]+)((?: [\w-]+(?:="[^"]*")?)*) -->/g)) {
    for (const file of ['.json', ...['', '-phone'].flatMap((size) => ['.webm', '.mp4', '.webp'].map((type) => size + type))]) {
      if (!existsSync(join(folder, 'video', name + file))) throw new Error(`The demo "${name}" needs video/${name}${file}.`);
    }
    const given = Object.fromEntries([...options.matchAll(/ ([\w-]+)(?:="([^"]*)")?/g)].map(([, key, value]) => [key, value ?? true]));
    if (!given.label) throw new Error(`The demo "${name}" needs a label that says what it shows.`);
    const film = JSON.parse(await readFile(join(folder, 'video', `${name}.json`), 'utf8'));
    html = html.replace(comment, () => demo(name, film, given));
  }
  return html;
}
