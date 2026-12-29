// Waits while a merge is being published. Until that is done, the checks of the live sites would look for what isn't online yet.
import { pathToFileURL } from 'node:url';

const RUNS = 'https://api.github.com/repos/o0lp/o0lp-site/actions/workflows/ci.yml/runs?branch=main&event=push&per_page=20';

/** Gives up after a while and says so, because an outage must not stay hidden behind one merge after the other. */
export async function waitForPublishing({ token = process.env.GH_TOKEN, limit = 25 * 60_000, pause = 30_000, sleep = (time) => new Promise((done) => setTimeout(done, time)), get = fetch } = {}) {
  for (let waited = 0; ; waited += pause) {
    let runs;
    try {
      const response = await get(RUNS, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'o0lp-site', ...(token && { authorization: `Bearer ${token}` }) }, signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
      runs = (await response.json()).workflow_runs;
    } catch (error) { return `Not waiting, because the state of publishing is unknown: ${error.message}`; }
    if (runs.every(({ status }) => status === 'completed')) return waited ? `Published after ${waited / 1000} seconds.` : 'Nothing is being published.';
    if (waited >= limit) return 'Still publishing. Checking anyway, so this may be a false alarm.';
    await sleep(pause);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(await waitForPublishing());
