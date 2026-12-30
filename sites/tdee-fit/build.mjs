// Fills in what would otherwise have to be kept in step by hand: the chart, the citation numbers and the breadcrumbs.
// <!-- cite:some-id --> becomes a numbered link to the entry with that id in references.html, numbered in page order.
// calculator.js is a copy of public/calculator.js in o0lp/tdee-calculator. Change it there first, where its own tests are.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BADGES, GROUPS } from './badge-list.js';
import { ACTIVITY_LEVELS, calculateTdee } from './calculator.js';

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const columns = { sedentary: 'Mostly sitting', light: 'Light, 1–3 days', moderate: 'Regular, 3–5 days', active: 'Active, 6–7 days' };
const people = { female: { age: 35, height: 165 }, male: { age: 35, height: 178 } };

export function chart(sex) {
  const rows = Array.from({ length: 15 }, (_, index) => 50 + index * 5).map((weight) => {
    const cells = Object.keys(ACTIVITY_LEVELS).map((activity) =>
      `<td>${whole.format(calculateTdee({ ...people[sex], weight, sex, units: 'metric', activity }).maintenance)}</td>`);
    return `<tr><th scope="row">${weight} kg<br>${whole.format(weight / 0.45359237)} lb</th>${cells.join('')}</tr>`;
  });
  const heads = Object.keys(ACTIVITY_LEVELS).map((activity) => `<th scope="col">${columns[activity]}</th>`);
  return `<div class="scroll" role="region" aria-label="Calories by weight, ${sex}" tabindex="0"><table data-testid="chart-${sex}"><thead><tr><th scope="col">Weight</th>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

/** The badges as text, so that the page also says something without its script. */
const badgeList = () => GROUPS.map(({ id: group, name }) => `<h2 id="${group}">${name}</h2><ul class="badges-list" data-testid="badges-group-${group}">${BADGES.filter((badge) => badge.group === group).map(({ id, name: badge, how }) =>
  `<li data-testid="badge-${id}"><img src="/badges/${id}.webp" alt="" width="88" height="88" loading="lazy"><b>${badge}</b><span>${how}</span><small class="state"></small></li>`).join('')}</ul>`).join('');
const badgeGroups = () => `<dl>${GROUPS.map(({ id, name }) => `<div><dt>${name}</dt><dd data-testid="badges-count-${id}">0 of ${BADGES.filter(({ group }) => group === id).length}</dd></div>`).join('')}</dl>`;

const trail = (host, file, html) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'TDEE Fit', item: `https://${host}/` },
    { '@type': 'ListItem', position: 2, name: html.match(/<h1>(.*?)<\/h1>/)[1], item: `https://${host}/${file.replace('.html', '')}` },
  ],
});

/** Keeps the parts for accounts only when site.json switches them on, or ACCOUNTS=on does on this computer. */
const withAccounts = (html, on) => html.replace(/<!-- if:accounts -->([\s\S]*?)(?:<!-- else:accounts -->([\s\S]*?))?<!-- end:accounts -->/g, (_, yes, no = '') => (on ? yes : no));

export default async function ({ out, site }) {
  const accounts = process.env.ACCOUNTS ? process.env.ACCOUNTS === 'on' : site.accounts;
  if (!accounts) await rm(join(out, 'account.html'));
  const references = await readFile(join(out, 'references.html'), 'utf8');
  const sources = [...references.matchAll(/<li id="([^"]+)" data-short="([^"]+)">/g)].map(([, id, name]) => ({ id, name }));
  // The dashboard has the same label as the start page.
  const start = await readFile(join(out, 'index.html'), 'utf8');
  const label = start.match(/<section class="facts"[\s\S]*?<\/section>/)[0];
  // Pictures of the app, and where to get it, are the same on the dashboard and on the page of the app.
  const previews = (await readFile(join(out, 'dashboard.html'), 'utf8')).match(/<ul class="previews"[\s\S]*?<\/ul>/)[0];
  const used = new Set();
  for (const file of (await readdir(out)).filter((name) => name.endsWith('.html'))) {
    let html = withAccounts(await readFile(join(out, file), 'utf8'), accounts);
    let count = 0;
    html = html
      .replace('<!-- energy-facts -->', () => label)
      .replace('<!-- app-previews -->', () => previews)
      .replace('<!-- app-soon -->', '<p class="soon" data-testid="app-soon"><strong>Coming soon to the App Store</strong> <span>For iPhone, iPad, Mac and Apple Watch. The app is not in the App Store yet. The download will be right here.</span></p>')
      .replace(/<!-- chart:(female|male) -->/g, (_, sex) => chart(sex))
      .replace('<!-- badge-count -->', BADGES.length).replace('<!-- badge-groups -->', badgeGroups).replace('<!-- badge-list -->', badgeList)
      .replace(/<!-- cite:([\w-]+) -->/g, (_, id) => {
        const index = sources.findIndex((source) => source.id === id);
        if (index < 0) throw new Error(`sites/tdee-fit/${file} cites ${id}, which is not in references.html.`);
        used.add(id);
        count += 1;
        return `&#8288;<span class="cite"><a href="/references#${id}" aria-label="Source ${index + 1}: ${sources[index].name}" data-testid="cite-${count}">${index + 1}</a></span>`;
      });
    const signIn = accounts ? `\n      <a class="sign-in" href="/account" data-testid="nav-account"${file === 'account.html' ? ' aria-current="page"' : ''}><span class="signed-out">Sign in</span><span class="signed-in">Signed in</span></a>` : '';
    // The themes and the badges work the same on every page, so they are added here.
    const themed = html
      .replace('<html lang="en">', '<html lang="en" data-theme="storm">')
      .replace('<link rel="stylesheet" href="/styles.css">', (link) => `${link}\n    <link rel="stylesheet" href="/themes.css">\n    <script src="/theme.js"></script>\n    <script type="module" src="/theme-picker.js"></script>\n    <script type="module" src="/badges.js"></script>`)
      .replace('<a href="/how-tdee-is-calculated" data-testid="nav-formula"', (formula) => `<a href="/dashboard" data-testid="nav-dashboard"${file === 'dashboard.html' ? ' aria-current="page"' : ''}>Dashboard</a>\n      ${formula}`)
      .replace(/<a href="\/help" data-testid="nav-help".*<\/a>/, (help) => `<a href="/badges" data-testid="nav-badges"${file === 'badges.html' ? ' aria-current="page"' : ''}>Badges</a>\n      ${help}`)
      .replace('<a href="/about" data-testid="about-link">', (about) => `<a href="/badges" data-testid="badges-link">Badges</a> · ${about}`)
      .replace(/<a class="brand".*<\/a>/, (brand) => `${brand}${signIn}\n      <button type="button" aria-haspopup="dialog" data-testid="theme-button">Theme</button>`);
    if (!themed.includes('data-theme="storm"') || !themed.includes('/theme-picker.js') || !themed.includes('theme-button') || !themed.includes('nav-badges') || !themed.includes('nav-dashboard') || !themed.includes('badges-link')) throw new Error(`sites/tdee-fit/${file} has no place for the themes or the badges.`);
    html = themed;
    if (file === 'references.html') {
      html = html.replace(/<ol class="refs">\s*<li id="([^"]+)"/g, (list, id) => list.replace('<ol', `<ol start="${sources.findIndex((source) => source.id === id) + 1}"`));
    }
    if (!['index.html', '404.html'].includes(file)) {
      html = html.replace('<!-- shared:head -->', (head) => `<script type="application/ld+json">${JSON.stringify(trail(site.host, file, html))}</script>\n    ${head}`);
    }
    await writeFile(join(out, file), html);
  }
  const unused = sources.filter(({ id }) => !used.has(id));
  if (unused.length) throw new Error(`references.html lists sources that no page cites: ${unused.map(({ id }) => id).join(', ')}.`);
}
