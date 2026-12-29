// Fills the project tiles on the home page. A project links to its own site once sites/<id>/ exists, and to its code until then.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const art = {
  'practice-automation': '<div class="art-page"><span></span><span></span><b>Check out</b><i>data-testid="checkout"</i></div>',
  'automation-framework': '<pre class="art-code"><b>public class</b> CheckoutTests : <em>SoftlyTest</em></pre>',
  softly: '<ul class="art-checks"><li>Status is OK</li><li class="bad">Total is 10</li><li>Has 3 items</li><li>Text starts with “re”</li></ul>',
  fetchly: '<div class="art-http"><span>GET /items/42</span><span>200 <small>OK</small></span></div>',
  waitr: '<div class="art-wait"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>',
  'many-skies': '<div class="art-skies"><span>61°</span><span>54°</span><span>47°</span><span>38°</span></div>',
  'fetchly-studio': '<div class="art-app"><p><b>GET</b> /pets <i>Passed</i></p><p><b>POST</b> /pets <i>Passed</i></p><p><b>DELETE</b> /pets/7 <i class="bad">Failed</i></p></div>',
  'tdee-calculator': '<div class="art-energy"><span></span><span></span><span></span></div>',
  'construction-estimator': '<svg class="art-plan" viewBox="0 0 240 110" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 96V48l62-32 62 32v48zM20 48h124M64 96V68h26v28M164 96V20m-6 6 6-6 6 6m-12 64 6 6 6-6M20 106h124"/></svg>',
  'game-starter-kit': '<svg class="art-plan" viewBox="0 0 240 110" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 8h220v94H10zM85 8v94M157 8v94M48 8v18M48 84v18M121 8v24M121 82v20M194 8v18M194 84v18"/><path d="M48 84C20 64 24 28 40 28c5 0 8 5 8 8 0-3 3-8 8-8 16 0 20 36-8 56zM121 32a25 25 0 1 0 .1 0zM174 84V46a20 20 0 0 1 40 0v38z"/></svg>',
  sportscardle: '<div class="art-cards"><i></i><i></i><i></i><i></i><i></i></div>',
  soon: '<div class="art-soon">?</div>',
};

export default async function build({ source, out, sites }) {
  await rm(join(out, 'projects.json'));
  const projects = JSON.parse(await readFile(join(source, 'projects.json'), 'utf8')).map((project) => {
    const site = sites.find(({ folder }) => folder === project.id);
    return { ...project, link: site ? `https://${site.host}/` : project.address ?? project.code };
  });
  const tile = ({ id, name, kind, text, action, link }) => `<article class="tile tile-${id}" data-testid="project-${id}">
          <div class="art" aria-hidden="true">${art[id]}</div>
          <div class="words">
            <p class="kind">${kind}</p>
            <h3>${name}</h3>
            <p>${text}</p>
            ${link ? `<a href="${link}" data-testid="project-${id}-link">${action}<span class="hidden">: ${name}</span></a>` : ''}
          </div>
        </article>`;
  const group = (name) => projects.filter((project) => project.group === name).map(tile).join('\n        ');
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': 'https://o0lp.com/#site', url: 'https://o0lp.com/', name: 'o0lp', publisher: { '@id': 'https://o0lp.com/#o0lp' } },
      { '@type': 'Organization', '@id': 'https://o0lp.com/#o0lp', name: 'o0lp', url: 'https://o0lp.com/', logo: 'https://o0lp.com/social.png', sameAs: ['https://github.com/o0lp', 'https://buymeacoffee.com/greggismonb'] },
      { '@type': 'ItemList', name: 'Projects by o0lp', itemListElement: projects.filter(({ link }) => link).map(({ name, link }, index) => ({ '@type': 'ListItem', position: index + 1, name, url: link })) },
    ],
  };
  const page = join(out, 'index.html');
  const html = (await readFile(page, 'utf8'))
    .replace(/<!-- projects:(\w+) -->/g, (_, name) => group(name))
    .replace('<!-- data -->', () => `<script type="application/ld+json">${JSON.stringify(data)}</script>`)
    .replace(/<!-- link:([\w-]+) -->/g, (_, id) => projects.find((project) => project.id === id).link);
  await writeFile(page, html);

  const contact = join(out, 'contact.html');
  const options = projects.map(({ id, name, code }) => `<option value="${id}"${code ? ` data-code="${code}"` : ''}>${name}</option>`).join('\n              ');
  await writeFile(contact, (await readFile(contact, 'utf8')).replace('<!-- projects:options -->', () => options));
}
