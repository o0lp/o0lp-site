// What the sites store and send is in privacy/privacy.json. These tests compare it with the code and with the privacy policy.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

for (const words of [['check'], ['policy', 'sites/home/privacy.html']]) test(`the list of stored data passes: ${words[0]}`, () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['privacy/privacy.mjs', ...words], { encoding: 'utf8' });
  expect(status, stdout + stderr).toBe(0);
});

test('the privacy policy says when it was last changed', () => {
  expect(readFileSync('sites/home/privacy.html', 'utf8')).toMatch(/Last changed on \d{1,2} \w+ 20\d\d/);
});
