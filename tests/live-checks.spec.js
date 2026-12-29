import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { waitForPublishing } from '../scripts/wait-for-publishing.mjs';

/** Answers with these states, one after the other, and then with the last one. */
async function wait(...states) {
  const pauses = [];
  const get = async () => {
    const state = states.length > 1 ? states.shift() : states[0];
    return state === 'broken' ? new Response(null, { status: 500 }) : Response.json({ workflow_runs: ['completed', state].map((status) => ({ status })) });
  };
  const said = await waitForPublishing({ get, limit: 90_000, pause: 30_000, sleep: async (time) => { pauses.push(time); } });
  return { said, pauses: pauses.length };
}

// On 2026-12-29 a site moved to a new address, and a check that started before it was online raised a false alarm.
test('The live checks wait until a merge is published', async () => {
  expect(await wait('queued', 'in_progress', 'completed')).toEqual({ said: 'Published after 60 seconds.', pauses: 2 });
  expect(await wait('completed')).toEqual({ said: 'Nothing is being published.', pauses: 0 });
});

test('They start anyway when publishing takes too long or its state is unknown', async () => {
  expect(await wait('in_progress')).toEqual({ said: expect.stringContaining('Checking anyway'), pauses: 3 });
  expect(await wait('broken')).toEqual({ said: expect.stringContaining('unknown'), pauses: 0 });
});

test('The workflow waits first, then takes the newest tests, and leaves pull requests alone', () => {
  const workflow = readFileSync(new URL('../.github/workflows/live-sites.yml', import.meta.url), 'utf8');
  const steps = ['wait-for-publishing.mjs', 'ref: ${{ github.ref_name }}', 'dotnet build'].map((step) => workflow.indexOf(step));
  expect(steps).not.toContain(-1);
  expect(steps).toEqual([...steps].sort((a, b) => a - b));
  expect(workflow).not.toContain('pull_request:');
});
