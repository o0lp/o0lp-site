// Copies the finished files of an app's release to a release of this repository. The addresses /download/... of the app's site lead there.
// Usage: node scripts/publish-downloads.mjs bidcarver 0.2.0
// It runs on a computer where gh is signed in as the owner, because a workflow here can't read the private repository of an app.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The repository of Bidcarver still has the name that the app had first.
const apps = {
  'fetchly-app': { name: 'Fetchly App', repository: 'fetchly-app', address: 'fetchlystudio.com' },
  bidcarver: { name: 'Bidcarver', repository: 'construction-estimator', address: 'bidcarver.com' },
};

/** Says what is wrong with the files of a release, or nothing. Every file has to be in the list, and every line of the list has to have its file. */
export function problems(folder) {
  const list = new Map(readFileSync(join(folder, 'SHA256SUMS.txt'), 'utf8').trim().split(/\r?\n/).map((line) => {
    const [, sum, file] = line.match(/^([0-9a-f]{64}) [ *](.+)$/) ?? [];
    return [file ?? line, sum];
  }));
  const files = readdirSync(folder).filter((file) => file !== 'SHA256SUMS.txt');
  return [
    ...files.filter((file) => !list.has(file)).map((file) => `SHA256SUMS.txt doesn't list ${file}.`),
    ...[...list].filter(([file]) => !files.includes(file)).map(([file]) => `${file} is in SHA256SUMS.txt but not in the release.`),
    ...files.filter((file) => list.has(file) && createHash('sha256').update(readFileSync(join(folder, file))).digest('hex') !== list.get(file)).map((file) => `${file} doesn't match its checksum.`),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, version] = process.argv.slice(2);
  const app = apps[id];
  if (!app || !/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error(`Give an app (${Object.keys(apps).join(' or ')}) and a version, such as 0.2.1.`);
  const gh = (...args) => execFileSync('gh', args, { stdio: 'inherit' });
  const folder = mkdtempSync(join(tmpdir(), 'downloads-'));
  const notes = `${folder}.md`;
  try {
    gh('release', 'download', `v${version}`, '--repo', `o0lp/${app.repository}`, '--dir', folder);
    const wrong = problems(folder);
    if (wrong.length) throw new Error(wrong.join('\n'));
    writeFileSync(notes, `Get it at https://${app.address}/download, which also says how to install it.\n\nLicense: https://${app.address}/license\n\nThe source code below is that of the websites, not of the app.\n`);
    // Fails when this version is already here, so published files never change.
    gh('release', 'create', `${id}-${version}`, ...readdirSync(folder).map((file) => join(folder, file)), '--repo', 'o0lp/o0lp-site', '--target', 'main', '--latest=false', '--title', `${app.name} ${version}`, '--notes-file', notes);
  } finally {
    rmSync(folder, { recursive: true });
    rmSync(notes, { force: true });
  }
}
