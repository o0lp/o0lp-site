// Remembers the programming language that the reader chose, for every page of the site. It runs in <head>, so that no other language shows first.
// A link can choose one too, such as /docs/getting-started?lang=python. The choice stays in the browser.
(() => {
  const root = document.documentElement;
  const read = () => { try { return localStorage.getItem('code-language'); } catch { return null; } };
  const save = value => { try { localStorage.setItem('code-language', value); } catch { /* Then it holds for this page only. */ } };
  const asked = new URLSearchParams(location.search).get('lang');
  const wanted = asked ?? read();
  if (/^\w+$/.test(wanted ?? '')) root.dataset.language = wanted;

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('language');
    if (!select) return;
    const known = [...select.options].some(option => option.value === wanted);
    if (known && asked) save(asked);
    select.value = known ? wanted : select.options[0].value;
    root.dataset.language = select.value;
    select.addEventListener('change', () => {
      root.dataset.language = select.value;
      save(select.value);
    });
    select.parentElement.hidden = false;
  });
})();
