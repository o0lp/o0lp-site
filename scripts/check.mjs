// What every page needs to be found, shared and used. The build fails when something is missing.
const count = (html, pattern) => (html.match(pattern) ?? []).length;
const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

export function checkPage(before, { file, html }) {
  const problems = [];
  const need = (ok, problem) => { if (!ok) problems.push(problem); };
  const text = withoutComments(html);
  const title = text.match(/<title>([\s\S]*?)<\/title>/)?.[1].trim() ?? '';
  const description = text.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  need(/<html lang="/.test(text), 'needs a lang on <html>');
  need(/<meta name="viewport"/.test(text), 'needs a viewport');
  need(title.length > 0 && title.length <= 65, `the title must have 1 to 65 characters, not ${title.length}`);
  need(description.length >= 50 && description.length <= 165, `the description must have 50 to 165 characters, not ${description.length}`);
  need(count(text, /<h1[\s>]/g) === 1, 'needs exactly one h1');
  need(count(text, /<main[\s>]/g) === 1, 'needs exactly one main');
  need(!html.includes('<!-- demo:'), 'has a demo that the build of its site did not fill in');
  need(/<!-- shared:head( [^>]*)? -->/.test(before), 'needs <!-- shared:head -->');
  need(before.includes('<!-- shared:footer -->'), 'needs <!-- shared:footer -->');
  need(file === '404.html' || before.includes('<!-- shared:support -->'), 'needs <!-- shared:support -->');
  need(!/<img(?![^>]*\balt=)/.test(text), 'an image has no alt');
  need(!/<[^>]+\son[a-z]+="/.test(text), 'put event handlers in a script file');
  for (const [, attributes, code] of text.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (attributes.includes('application/ld+json')) {
      try { JSON.parse(code); } catch { problems.push('its structured data is not valid JSON'); }
    } else need(attributes.includes('src='), 'put scripts in a file');
  }
  // Tests find elements by these ids, so nothing a visitor can use may lack one, and one id may not mean two things.
  const ids = new Set();
  for (const [tag, name] of text.matchAll(/<(a|button|dialog|footer|form|h1|header|input|main|nav|section|select|summary|textarea)(?=[\s>])[^>]*>/g)) {
    need(/\sdata-testid="[^"]+"/.test(tag), `needs a data-testid on ${tag.length > 90 ? `${tag.slice(0, 90)}…` : tag}`);
  }
  for (const [, id] of text.matchAll(/<[a-z][^>]*\sdata-testid="([^"]*)"/g)) {
    need(!ids.has(id), `uses the data-testid "${id}" twice`);
    ids.add(id);
  }
  return problems;
}

/** A tour stays short, and every step has its part on the start page. */
export function checkTour({ title, line, steps = [], look = {} }, html) {
  const problems = [];
  const need = (ok, problem) => { if (!ok) problems.push(problem); };
  need(title && line, 'needs a title and a line for the question');
  need(steps.length >= 3 && steps.length <= 5, `needs 3 to 5 steps, not ${steps.length}`);
  for (const name of ['paper', 'ink', 'line', 'accent', 'on']) need(look[name], `needs the color "${name}" in "look"`);
  for (const { at, title: name, text } of steps) {
    need(name && text && text.length <= 130, `the step for ${at} needs a title, and a text of at most 130 characters`);
    const id = at?.match(/^\[data-testid=([\w-]+)\]$/)?.[1];
    need(id && html.includes(`data-testid="${id}"`), `${at} must be [data-testid=…] of something on the start page`);
  }
  return problems;
}

export function checkSite(pages, files) {
  const problems = [];
  for (const file of ['index.html', '404.html', 'icon.svg', 'icon-192.png', 'social.png']) if (!files.includes(file)) problems.push(`needs ${file}`);
  for (const [what, pattern] of [['title', /<title>([\s\S]*?)<\/title>/], ['description', /<meta name="description" content="([^"]*)"/]]) {
    const seen = new Map();
    for (const { path, html } of pages) {
      const value = html.match(pattern)?.[1];
      if (value && seen.has(value)) problems.push(`${path} and ${seen.get(value)} have the same ${what}`);
      seen.set(value, path);
    }
  }
  const paths = new Set([...pages.map(({ path }) => path), ...files.map((file) => `/${file}`), '/sitemap.xml', '/robots.txt']);
  for (const { path, html } of pages) {
    const ids = (page) => new Set([...page.html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
    for (const [, link] of withoutComments(html).matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(link)) continue;
      const url = new URL(link, `https://site.test${path}`);
      const target = pages.find((page) => page.path === url.pathname);
      if (!paths.has(url.pathname)) problems.push(`${path} links to ${link}, which does not exist`);
      else if (url.hash && target && !ids(target).has(url.hash.slice(1))) problems.push(`${path} links to ${link}, but nothing there has that id`);
    }
  }
  return problems;
}
