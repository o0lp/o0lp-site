#!/usr/bin/env node
// Keeps the list of what is stored about people, and who gets it, in step with the code. The list is privacy.json beside this file.
// This file needs nothing else, so that each project can have a copy with its own privacy.json.
//   node privacy.mjs check              says what is wrong: something stored or an outside address that the list doesn't have, or the other way around
//   node privacy.mjs policy [file]      compares the list with the privacy policy, at its address or in a file
//   node privacy.mjs list               the whole list for a person to read, such as for the answers in App Store Connect
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ACCOUNT = 'with the account', NOTHING = 'nothing';
/** Words in the name of a column that mean something about a person. One of these needs a reason of its own. */
const PERSONAL = /^(e?mail|user|name|birth|birthday|born|dob|age|sex|gender|phone|mobile|tel|address|street|city|zip|postcode|country|place|places|lat|latitude|lon|lng|longitude|location|geo|ip|agent|device|weight|height|waist|health|heart|mood|sleep|calories|food|diet|illness|allergy|allergies|photo|picture|avatar|face|race|religion|contact|contacts|card|iban|ssn|password|passport)$/i;
/** Apple's own parts that reach a person's data, or send it on. */
const SENSITIVE = ['AdSupport', 'AppTrackingTransparency', 'AVFoundation', 'CloudKit', 'Contacts', 'CoreBluetooth', 'CoreLocation', 'CoreMotion', 'CoreTelephony', 'EventKit', 'GameKit', 'HealthKit', 'HomeKit', 'MapKit', 'MessageUI', 'Photos', 'PhotosUI', 'Speech', 'WeatherKit'];
/** What a Cloudflare Worker can keep something in, or send it with. */
const STORES = ['analytics_engine_datasets', 'd1_databases', 'durable_objects', 'hyperdrive', 'kv_namespaces', 'logpush', 'pipelines', 'queues', 'r2_buckets', 'send_email', 'tail_consumers', 'vectorize'];
/** Names of formats. Nothing is ever asked from them. */
const FORMATS = /^(www\.w3\.org|schema\.org|localhost)$/;

const plain = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/(^|\s)\/\/.*$/gm, '$1');
const split = (text) => { let deep = 0, part = ''; const parts = []; for (const c of text) { if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) { parts.push(part); part = ''; } else part += c; } return [...parts, part].map((one) => one.trim()).filter(Boolean); };
const word = (text) => text.replace(/^["`[]|["`\]]$/g, '');

/** The tables that some code makes, each with its columns. What can't be read is a problem, because it would be missing without a word. */
export function tablesIn(text) {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)(\/\/|--).*$/gm, '$1'), tables = {}, problems = [];
  for (const made of code.matchAll(/\bCREATE\s+(?:TEMP(?:ORARY)?\s+|VIRTUAL\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\S*?)\s*(\(|AS\b|USING\b|$|\s)/gi)) {
    const name = word(made[1]), from = made.index + made[0].length;
    let deep = 1, to = from;
    if (made[2] === '(') for (; to < code.length && deep; to++) { if (code[to] === '(') deep++; if (code[to] === ')') deep--; }
    const inside = code.slice(from, to - 1);
    if (made[2] !== '(' || deep || !/^\w+$/.test(name) || inside.includes('${')) { problems.push(`can’t read the table “${name || code.slice(made.index, made.index + 40)}”. Write its name and columns out`); continue; }
    const columns = split(inside).map((part) => word(part.split(/\s/)[0])).filter((part) => !/^(PRIMARY|UNIQUE|CHECK|FOREIGN|CONSTRAINT)\b/i.test(part));
    tables[name] = [...new Set([...tables[name] ?? [], ...columns])];
  }
  for (const [, table, column] of code.matchAll(/\bALTER\s+TABLE\s+(\S+)\s+ADD\s+(?:COLUMN\s+)?(\S+)/gi)) (tables[word(table)] ??= []).push(word(column));
  return { tables, problems };
}

/** The outside addresses in one file. In a page, a link that a person has to tap isn't one: only what the browser loads or sends by itself. */
export function hostsIn(file, text) {
  let code = plain(text);
  if (/\.html?$/.test(file)) {
    const scripts = [...code.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi)].filter(([, , how]) => !/application\/ld\+json/.test(how)).map(([, , , inside]) => inside);
    const loads = [...code.matchAll(/<(\w+)\b[^>]*>/g)].flatMap(([tag, name]) => [...tag.matchAll(/\s(src|srcset|poster|action|formaction|data|style|href)\s*=\s*("[^"]*"|'[^']*')/gi)]
      .filter(([, key]) => key.toLowerCase() !== 'href' || (name.toLowerCase() === 'link' && /\brel\s*=\s*["']?[^"'>]*\b(stylesheet|preload|modulepreload|prefetch|preconnect|dns-prefetch|icon|manifest)\b/i.test(tag))).map(([, , value]) => value));
    code = [...scripts, ...loads].join('\n');
  }
  const hosts = new Set(), problems = [];
  for (const [whole, host] of code.matchAll(/(?:\b(?:https?|wss?):|(?<=["'`(=\s]))\/\/((?:[\w*-]+\.)+[a-z]{2,}|\$\{[^}]*\}|\\\([^)]*\)|localhost)/gi)) {
    if (/^(\$|\\)/.test(host)) problems.push(`puts an address together (“${whole}”), so nobody can see where it leads. Write the hosts out, or name the file in "together"`);
    else if (!FORMATS.test(host)) hosts.add(host.toLowerCase());
  }
  return { hosts: [...hosts], problems };
}

/** What Apple's privacy file says is collected. */
export function appleIn(text) {
  const part = text.match(/<key>NSPrivacyCollectedDataTypes<\/key>\s*(<array\s*\/>|<array>[\s\S]*)/)?.[1] ?? '';
  return { kinds: [...part.matchAll(/<string>NSPrivacyCollectedDataType(?!Purpose)(\w+)<\/string>/g)].map(([, kind]) => kind), tracking: /<key>NSPrivacyTracking<\/key>\s*<true\s*\/>/.test(text) };
}

/** Swift packages and Apple's own parts in one file. */
export const swiftIn = (text) => [...plain(text).matchAll(/^\s*(?:@\w+\s+)*import\s+(?:(?:struct|class|enum|func|protocol)\s+)?(\w+)/gm)].map(([, name]) => name).filter((name) => SENSITIVE.includes(name)).concat(/\bNSUbiquitousKeyValueStore\b/.test(plain(text)) ? ['iCloud'] : []);
const packagesIn = (file, text) => file.endsWith('.json') ? Object.keys({ ...JSON.parse(text).dependencies, ...JSON.parse(text).optionalDependencies })
  : [...plain(text).matchAll(/(?:repositoryURL\s*=\s*|\burl:\s*)"[^"]*?([\w.-]+?)(?:\.git)?"/g)].map(([, name]) => name);
/** Cloudflare's file may have comments and commas at the end of a list. */
const json = (text) => JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\/\*[\s\S]*?\*\/|\/\/.*$/gm, (_, string) => string ?? '').replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, string) => string ?? ''));
export function storesIn(text) {
  const all = json(text), found = [];
  for (const part of [all, all.worker ?? {}]) for (const kind of STORES) {
    const value = part[kind]; if (!value) continue;
    const rows = Array.isArray(value) ? value : value.bindings ?? value.producers ?? [value];
    for (const row of rows) found.push(row.binding ?? row.name ?? kind);
  }
  return found;
}

const words = (kind) => kind.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const flat = (text) => text.replace(/\s+/g, ' ').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').trim();

/** `found` has what the code does, as `load` reads it. */
export function check(list, found) {
  const problems = [...found.problems], { tables = {}, hosts = {}, libraries = {}, stores = {}, named = [] } = list;
  const same = (kind, there, listed, fix) => {
    for (const one of there) if (!listed.includes(one)) problems.push(`${kind} “${one}” isn’t in the list. ${fix}`);
    for (const one of listed) if (!there.includes(one)) problems.push(`${kind} “${one}” is in the list, but not in the code any more. Take it out`);
  };
  const told = (kind, name, row, keys) => { for (const key of keys) if (typeof row?.[key] !== 'string' || !row[key].trim()) problems.push(`${kind} “${name}” needs "${key}"`); };
  same('The table', Object.keys(found.tables), Object.keys(tables), 'Say why it is there, when it is deleted, and what each column holds');
  same('The store', found.stores, Object.keys(stores), 'Say what is kept in it');
  same('The library', found.libraries, Object.keys(libraries), 'Say what its maker gets about people. Look it up in its privacy page');
  same('The address', found.hosts, [...Object.keys(hosts), ...named], 'If something is sent there, add it to "hosts" with what it gets. If it is only a link or a name, add it to "named"');
  for (const host of named) if (hosts[host]) problems.push(`The address “${host}” is in "hosts" and in "named"`);
  for (const [name, why] of Object.entries(stores)) if (!why?.trim?.()) problems.push(`The store “${name}” needs a line on what is kept in it`);

  const kinds = new Set(), apple = (kind, name, row) => {
    if (!list.apple) return;
    if (!Array.isArray(row.apple)) problems.push(`${kind} “${name}” needs "apple": the kinds of data that Apple’s privacy file has to name for it, or [] for none`);
    else for (const one of row.apple) kinds.add(one);
  };
  for (const [name, row] of Object.entries(tables)) {
    told('The table', name, row, ['why', 'gone', 'policy']); apple('The table', name, row);
    const columns = row.columns ?? {};
    same('The column', (found.tables[name] ?? []).map((column) => `${name}.${column}`), Object.keys(columns).map((column) => `${name}.${column}`), 'Say what it holds');
    for (const [column, what] of Object.entries(columns)) {
      if (!(typeof what === 'string' ? what : what?.what)?.trim()) problems.push(`The column “${name}.${column}” needs a line on what it holds`);
      const about = column.split(/_|(?<=[a-z])(?=[A-Z])/).find((part) => PERSONAL.test(part));
      if (about && !what?.allowed?.trim?.()) problems.push(`The column “${name}.${column}” sounds like something about a person (“${about}”). Don’t store it, or write { "what": …, "allowed": why it may be kept }`);
    }
  }
  for (const [kind, rows] of [['The address', hosts], ['The library', libraries]]) for (const [name, row] of Object.entries(rows)) {
    told(kind, name, row, ['why', 'gets']);
    if (row.gets === NOTHING) continue;
    told(kind, name, row, ['policy']); apple(kind, name, row);
  }
  if (list.apple) {
    const declared = new Set(found.apple.flatMap(({ kinds: some }) => some));
    for (const one of kinds) if (!declared.has(one)) problems.push(`Apple’s privacy file doesn’t name “${one}”, and the list says that it is collected`);
    for (const one of declared) if (!kinds.has(one)) problems.push(`Apple’s privacy file names “${one}”, and nothing in the list says so`);
    for (const { file, tracking } of found.apple) if (tracking && !list.apple.tracking) problems.push(`${file} says that the app tracks people. The list doesn’t`);
    if (found.answers !== undefined) for (const one of declared) if (!flat(found.answers).toLowerCase().includes(words(one))) problems.push(`The answers for the store don’t name “${words(one)}”, and Apple’s privacy file does`);
  }
  return problems;
}

/** Each line of the list that people have to be told about, with the words of the policy that tell them. */
export const promises = (list) => ['tables', 'hosts', 'libraries'].flatMap((kind) => Object.entries(list[kind] ?? {}).filter(([, row]) => row.policy).map(([name, row]) => ({ name, policy: row.policy })));
export function compare(list, page) {
  const text = flat(page.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(a|b|strong|em|i|code|span)\b[^>]*>/gi, '').replace(/<[^>]*>/g, ' ').replace(/&(?:#39|rsquo|lsquo|apos);/g, "'").replace(/&(?:quot|ldquo|rdquo);/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
  return promises(list).filter(({ policy }) => !text.includes(flat(policy))).map(({ name, policy }) => `The privacy policy doesn’t say “${policy}” any more, which is what it told people about “${name}”`);
}

export function load(folder) {
  const list = JSON.parse(readFileSync(join(folder, 'privacy.json'), 'utf8')), problems = [], { read = {} } = list;
  const files = (kind) => {
    const all = read[kind] ?? [], out = new Set(all.filter((one) => one.startsWith('!')).flatMap((one) => globSync(one.slice(1), { cwd: folder }))), found = new Set();
    for (const pattern of all.filter((one) => !one.startsWith('!'))) {
      const some = globSync(pattern, { cwd: folder }).filter((file) => !/(^|[\\/])node_modules[\\/]/.test(file) && statSync(join(folder, file)).isFile());
      // A pattern that finds nothing would let everything pass unseen.
      if (!some.length) problems.push(`privacy.json: there is no file “${pattern}”`);
      for (const file of some) if (!out.has(file)) found.add(file);
    }
    return [...found].sort().map((file) => [file.replaceAll('\\', '/'), readFileSync(join(folder, file), 'utf8')]);
  };
  const database = files('database'), tables = {}, hosts = new Set(), libraries = new Set(), stores = new Set();
  for (const kind of Object.keys(read)) if (!['database', 'stores', 'code', 'libraries', 'apple'].includes(kind)) problems.push(`privacy.json: doesn’t know "${kind}" in "read"`);
  for (const [file, text] of database) {
    const found = tablesIn(text);
    problems.push(...found.problems.map((one) => `${file} ${one}`));
    for (const [name, columns] of Object.entries(found.tables)) tables[name] = [...new Set([...tables[name] ?? [], ...columns])];
  }
  for (const [, text] of files('stores')) for (const one of storesIn(text)) stores.add(one);
  const together = new Set();
  for (const [file, text] of files('code')) {
    const found = hostsIn(file, text);
    for (const one of found.hosts) hosts.add(one);
    if (found.problems.length && list.together?.[file]) together.add(file); else problems.push(...found.problems.map((one) => `${file} ${one}`));
    if (file.endsWith('.swift')) for (const one of swiftIn(text)) libraries.add(one);
    // A table in a file that nobody named would be missed.
    if (/\bCREATE\s+TABLE\b/i.test(plain(text)) && !database.some(([other]) => other === file)) problems.push(`${file} makes a table, and "database" in privacy.json doesn’t name the file`);
  }
  for (const file of Object.keys(list.together ?? {})) if (!together.has(file)) problems.push(`"together" names ${file}, which puts no address together any more. Take it out`);
  for (const [file, text] of files('libraries')) for (const one of packagesIn(file, text)) libraries.add(one);
  const apple = files('apple').map(([file, text]) => ({ file, ...appleIn(text) }));
  if (list.apple && !apple.length) problems.push('privacy.json has "apple", but names no privacy file of Apple in "read"');
  const answers = list.apple?.answers;
  if (answers && !existsSync(join(folder, answers))) problems.push(`privacy.json: there is no file “${answers}”`);
  return { list, found: { tables, hosts: [...hosts], libraries: [...libraries], stores: [...stores], apple, problems, ...(answers && existsSync(join(folder, answers)) && { answers: readFileSync(join(folder, answers), 'utf8') }) } };
}

async function run(folder, what = 'check', file) {
  const { list, found } = load(folder);
  if (what === 'list') {
    for (const [name, row] of Object.entries(list.tables ?? {})) console.log(`\n${name}: ${row.why}\n  Deleted: ${row.gone}\n${Object.entries(row.columns).map(([column, about]) => `  - ${column}: ${about.what ?? about}`).join('\n')}`);
    for (const kind of ['hosts', 'libraries']) for (const [name, row] of Object.entries(list[kind] ?? {})) console.log(`\n${name}: ${row.why}\n  Gets: ${row.gets}`);
    return 0;
  }
  let problems;
  if (what === 'check') problems = check(list, found);
  else if (what === 'policy') {
    if (!file && !list.policy) { console.error('✗ privacy.json has no "policy" with the address of the privacy policy.'); return 1; }
    // A policy that could not be read is a failure, not a pass.
    const from = file ?? list.policy;
    let page;
    if (/^https:/.test(from)) {
      try { const answer = await fetch(from, { signal: AbortSignal.timeout(20_000) }); if (!answer.ok) throw new Error(`it answered ${answer.status}`); page = await answer.text(); } catch (error) { console.error(`✗ Could not read ${from}: ${error.message}. So nothing was compared.`); return 1; }
    } else page = readFileSync(from, 'utf8');
    problems = compare(list, page);
  } else { console.error('Use check, policy or list.'); return 2; }
  for (const problem of problems) console.error(`✗ ${problem}`);
  if (!problems.length) console.log(what === 'policy' ? `✓ The privacy policy says all ${promises(list).length} things that the list relies on` : `✓ ${Object.keys(found.tables).length} tables, ${Object.keys(list.hosts ?? {}).length} addresses that get something and ${found.libraries.length} libraries, all in the list`);
  return problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await run(dirname(fileURLToPath(import.meta.url)), ...process.argv.slice(2));
