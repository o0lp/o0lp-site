// Copies the guides of each package from the release named in packages.json. Run it after you change a "ref".
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const packages = JSON.parse(await readFile(new URL('packages.json', import.meta.url), 'utf8'));
for (const [name, { repo, ref, docs }] of Object.entries(packages)) {
  const files = await Promise.all([...docs.map(({ slug }) => `docs/${slug}.md`), 'changelog.md'].map(async file => {
    const url = `https://raw.githubusercontent.com/o0lp/${repo}/${ref}/${file}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    return [file.split('/').pop(), (await response.text()).replaceAll('\r\n', '\n')];
  }));
  const folder = new URL(`${name}/`, import.meta.url);
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  for (const [file, text] of files) await writeFile(new URL(file, folder), text);
  console.log(`${name}: ${files.length} files from ${ref}`);
}
