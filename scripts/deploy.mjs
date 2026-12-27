// Deploys every site, each as its own Cloudflare Worker. One that fails doesn't stop the others.
//   npm run deploy                  every site
//   npm run deploy -- home softly   only these
//   npm run deploy:check            checks them without deploying
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { build, root } from './build.mjs';

const dryRun = process.argv.includes('--dry-run');
const wanted = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const sites = await build();
for (const name of wanted) if (!sites.some(({ folder }) => folder === name)) throw new Error(`There is no site called ${name}.`);

const failed = [];
for (const { folder, host } of sites.filter((site) => !wanted.length || wanted.includes(site.folder))) {
  console.log(`\n${dryRun ? 'Checking' : 'Deploying'} ${host}`);
  const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
  const { status } = spawnSync(process.execPath, [wrangler, 'deploy', '--config', join('dist/workers', `${folder}.json`), ...(dryRun ? ['--dry-run'] : [])], { cwd: root, stdio: 'inherit' });
  if (status !== 0) failed.push(host);
}
if (failed.length) { console.error(`\nFailed: ${failed.join(', ')}`); process.exitCode = 1; }
