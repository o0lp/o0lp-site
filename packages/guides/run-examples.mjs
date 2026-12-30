// Runs the examples of the guides, in every language. "npm run examples -- softly csharp" runs only some of them.
// With --update, the outputs that the guides show are written again. Look at them before you commit.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// How to run the examples of a language, in their own folder. A new language adds its line here.
const COMMANDS = {
  csharp: ['dotnet', ['test', '--nologo']],
  python: ['python', ['-m', 'pytest', '-q']],
  typescript: ['npm', ['test']],
  java: ['mvn', ['-B', '-ntp', 'test']],
};

// On GitHub, a report links to the commit that was tested. The guides show the report of a run on your own computer.
// The examples in C#, Python and TypeScript take these variables away themselves, which a running Java can't.
const BUILD = /^(GITHUB_|TF_BUILD|BUILD_)/;
const environment = language => Object.fromEntries(Object.entries(process.env).filter(([name]) => language !== 'java' || !BUILD.test(name)));

const wanted = process.argv.slice(2).filter(argument => !argument.startsWith('--'));
const update = process.argv.includes('--update');
const names = (await readdir(here)).filter(name => existsSync(path.join(here, name, 'examples')));
const unknown = wanted.filter(word => !names.includes(word) && !COMMANDS[word]);
if (unknown.length) throw new Error(`Not a package or language: ${unknown.join(', ')}`);

const runs = [];
for (const name of names.filter(one => !wanted.some(word => names.includes(word)) || wanted.includes(one))) {
  for (const language of await readdir(path.join(here, name, 'examples'))) {
    if (wanted.some(word => COMMANDS[word]) && !wanted.includes(language)) continue;
    if (!COMMANDS[language]) throw new Error(`Say in run-examples.mjs how to run the examples in ${language}.`);
    runs.push({ name, language });
  }
}
if (!runs.length) throw new Error('No examples to run.');

// They share nothing, so they run at the same time. The practice site keeps the data of each run apart. Each shows its output when it is done.
async function run({ name, language }) {
  const [command, args] = COMMANDS[language];
  const output = path.join(here, name, 'output', language);
  await mkdir(output, { recursive: true });
  let text = '';
  const code = await new Promise((done, fail) => {
    const child = spawn(command, args, {
      cwd: path.join(here, name, 'examples', language),
      shell: process.platform === 'win32', // npm and mvn are scripts there.
      env: { ...environment(language), OUTPUT_DIRECTORY: output, UPDATE_OUTPUT: update ? '1' : '' },
    });
    child.stdout.on('data', part => { text += part; });
    child.stderr.on('data', part => { text += part; });
    child.on('error', fail).on('close', done);
  });
  console.log(`\n${name}, ${language}\n${text.trim()}`);
  return code === 0 ? null : `${name} in ${language}`;
}

const failed = (await Promise.all(runs.map(run))).filter(Boolean);
if (failed.length) {
  console.error(`\nFailed: ${failed.join(', ')}`);
  process.exitCode = 1;
}
