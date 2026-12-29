import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { problems } from '../scripts/publish-downloads.mjs';

test('downloads are only published when every file matches its checksum', () => {
  const folder = mkdtempSync(join(tmpdir(), 'downloads-test-'));
  const sum = (text) => createHash('sha256').update(text).digest('hex');
  const list = (lines) => writeFileSync(join(folder, 'SHA256SUMS.txt'), `${lines.join('\n')}\n`);
  try {
    writeFileSync(join(folder, 'App-windows-x64.zip'), 'windows');
    list([`${sum('windows')}  App-windows-x64.zip`]);
    expect(problems(folder)).toEqual([]);
    writeFileSync(join(folder, 'App-linux-x64.tar.gz'), 'linux');
    expect(problems(folder)).toEqual(["SHA256SUMS.txt doesn't list App-linux-x64.tar.gz."]);
    list([`${sum('windows')}  App-windows-x64.zip`, `${sum('other')}  App-linux-x64.tar.gz`, `${sum('mac')}  App-macos.zip`]);
    expect(problems(folder)).toEqual(['App-macos.zip is in SHA256SUMS.txt but not in the release.', "App-linux-x64.tar.gz doesn't match its checksum."]);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
