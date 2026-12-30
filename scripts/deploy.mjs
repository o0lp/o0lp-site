// Deploys every site, each as its own Cloudflare Worker. One that fails doesn't stop the others.
//   npm run deploy                  every site
//   npm run deploy -- home softly   only these
//   npm run deploy:check            checks them without deploying
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, root } from './build.mjs';
import { announce, dateChanges } from './changes.mjs';

const dryRun = process.argv.includes('--dry-run');
const wanted = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const sites = await build();
for (const name of wanted) if (!sites.some(({ folder }) => folder === name)) throw new Error(`There is no site called ${name}.`);

const { indexNowKey } = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
const failed = [];
for (const { folder, host, redirect, secrets = [] } of sites.filter((site) => !wanted.length || wanted.includes(site.folder))) {
  console.log(`\n${dryRun ? 'Checking' : 'Deploying'} ${host}`);
  const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
  // Secrets come from the environment and never touch the repository. Cloudflare keeps the ones that are missing here.
  const known = secrets.filter((name) => process.env[name]);
  for (const name of secrets) if (!dryRun && !known.includes(name)) console.log(`::warning::${name} is not set, so ${host} keeps the value it has, if any. See docs/deployment.md.`);
  const temporary = known.length && !dryRun ? mkdtempSync(join(tmpdir(), 'o0lp-')) : null;
  const options = dryRun ? ['--dry-run'] : [];
  if (temporary) {
    writeFileSync(join(temporary, 'secrets.json'), JSON.stringify(Object.fromEntries(known.map((name) => [name, process.env[name]]))), { mode: 0o600 });
    options.push('--secrets-file', join(temporary, 'secrets.json'));
  }
  // Neither of these may stop a deployment: search engines find the pages without them too, only later.
  const changed = dryRun || redirect ? [] : await dateChanges({ host, out: join(root, 'dist', folder) });
  const { status } = spawnSync(process.execPath, [wrangler, 'deploy', '--config', join('dist/workers', `${folder}.json`), ...options], { cwd: root, stdio: 'inherit' });
  if (temporary) rmSync(temporary, { recursive: true });
  if (status !== 0) failed.push(host);
  else if (changed.length) console.log(await announce({ host, paths: changed, key: indexNowKey }));
}
if (failed.length) { console.error(`\nFailed: ${failed.join(', ')}`); process.exitCode = 1; }
