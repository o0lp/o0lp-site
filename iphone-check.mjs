import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const driver = spawn('safaridriver', ['-p', '4755'], { stdio: 'inherit' });
await wait(3000);
const call = async (method, path, body) => {
  const answer = await (await fetch(`http://127.0.0.1:4755${path}`, { method, body: body && JSON.stringify(body) })).json();
  if (answer.value?.error) throw new Error(JSON.stringify(answer.value).slice(0, 500));
  return answer.value;
};
let id;
let bad = 0;
try {
  const session = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone' } } });
  id = `/session/${session.sessionId}`;
  console.log(session.capabilities);
  const run = (script, ...args) => call('POST', `${id}/execute/sync`, { script, args });
  for (const [site, names] of [['fetchly-app', ['tour', 'chain']], ['construction-estimator', ['tour', 'takeoff', 'sources', 'revisions']]]) {
    for (const name of names) {
      await call('POST', `${id}/url`, { url: `${process.env.BASE?.replace('SITE', site) ?? `http://${site}.localhost:4173/`}` });
      await wait(2000);
      const button = await call('POST', `${id}/element`, { using: 'css selector', value: `[data-testid=demo-${name}-play]` });
      await run('arguments[0].scrollIntoView({block:"center"})', button);
      await wait(700);
      await call('POST', `${id}/element/${Object.values(button)[0]}/click`, {});
      await wait(6000);
      const state = await run(`const v=document.querySelector('[data-testid=demo-${name}-video]');return [v.closest('.demo').dataset.state,v.currentTime,v.paused,v.readyState,v.error&&v.error.message]`);
      console.log('RESULT', site, name, JSON.stringify(state));
      if (!(state[1] > 1)) bad++;
      writeFileSync(`shot-${site}-${name}.png`, Buffer.from(await call('GET', `${id}/screenshot`), 'base64'));
    }
  }
} catch (problem) { console.log('ERR', problem.message); bad++; } finally {
  if (id) await call('DELETE', id).catch(() => {});
  driver.kill();
}
process.exit(bad ? 1 : 0);
