// Taps the play button of every demo in Safari on a simulated iPhone, and fails when a video doesn't play.
// It needs a Mac with Xcode, a started simulator and the sites on port 4173. See .github/workflows/apple-videos.yml.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const demos = {
  'fetchly-studio': [['flow'], ['code'], ['tour', 'job-tour'], ['chain', 'job-chain'], ['data-table', 'job-table'], ['curl', 'job-curl']],
  'bidcarver': [['tour'], ['takeoff'], ['sources'], ['revisions']],
  'softly': [['tour']],
  'fetchly': [['tour']],
  'waitr': [['tour']],
};
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const driver = spawn('safaridriver', ['-p', '4755'], { stdio: 'inherit' });
const call = async (method, path, body) => {
  const answer = await (await fetch(`http://localhost:4755${path}`, { method, body: body && JSON.stringify(body) })).json();
  if (answer.value?.error) throw new Error(`${path}: ${answer.value.error}. ${answer.value.message}`);
  return answer.value;
};
const until = async (what, check) => {
  for (let tries = 0; tries < 60; tries++) {
    const found = await check().catch(() => false);
    if (found) return found;
    await wait(500);
  }
  throw new Error(`Waited too long for ${what}.`);
};

let session;
let failed = 0;
mkdirSync('results/iphone', { recursive: true });
try {
  await until('safaridriver', () => call('GET', '/status'));
  const { sessionId, capabilities } = await call('POST', '/session', {
    capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true } },
  });
  session = `/session/${sessionId}`;
  console.log(capabilities);
  const run = (script, ...args) => call('POST', `${session}/execute/sync`, { script, args });
  const find = (id) => until(id, () => call('POST', `${session}/element`, { using: 'css selector', value: `[data-testid="${id}"]` }));
  // A page that still loads moves, and then a tap lands beside the button. GitHub's simulator is slow enough for that.
  const tap = async (id) => {
    await until('the page', () => run("return document.readyState === 'complete'"));
    const element = await find(id);
    let before;
    await until(`${id} to stay in its place`, async () => {
      const place = JSON.stringify(await run(`arguments[0].scrollIntoView({ block: 'center', behavior: 'instant' });
        const { x, y, width, height } = arguments[0].getBoundingClientRect(); return [x, y, width, height];`, element));
      const still = place === before;
      before = place;
      return still;
    });
    console.log('Taps', id, 'at', before, await run(`const box = arguments[0].getBoundingClientRect();
      const there = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return { onTop: there?.closest('[data-testid]')?.dataset.testid, width: innerWidth, height: innerHeight };`, element));
    await call('POST', `${session}/element/${Object.values(element)[0]}/click`, {});
  };
  for (const [site, films] of Object.entries(demos)) {
    for (const [name, tab] of films) {
      await call('POST', `${session}/url`, { url: `http://${site}.localhost:4173/` });
      if (tab) await tap(tab);
      await tap(`demo-${name}-play`);
      const look = () => run(`const video = document.querySelector('[data-testid="demo-${name}-video"]');
        return { time: video.currentTime, paused: video.paused, state: video.closest('.demo').dataset.state, error: video.error?.message };`);
      const plays = await until('the video', async () => { const now = await look(); return !now.paused && now.time > 1; }).catch(() => false);
      if (!plays) failed++;
      console.log(plays ? 'Plays:' : 'DOES NOT PLAY:', site, name, await look());
      writeFileSync(`results/iphone/${site}-${name}.png`, Buffer.from(await call('GET', `${session}/screenshot`), 'base64'));
    }
  }
} catch (problem) {
  console.error(problem);
  failed++;
} finally {
  if (session) await call('DELETE', session).catch(() => {});
  driver.kill();
}
process.exit(failed ? 1 : 0);
