// Shows one of the demos at a time. Without this script the page shows all of them, one below the other.
const list = document.querySelector('[data-tabs]');
const tabs = [...list.children];

const choose = (tab) => {
  for (const each of tabs) {
    const chosen = each === tab;
    each.setAttribute('aria-selected', chosen);
    each.tabIndex = chosen ? 0 : -1;
    const panel = document.getElementById(each.dataset.panel);
    panel.hidden = !chosen;
    if (!chosen) panel.querySelector('video').pause();
  }
};

list.setAttribute('role', 'tablist');
list.setAttribute('aria-label', 'Demos');
list.setAttribute('aria-orientation', 'vertical');
for (const tab of tabs) {
  const panel = document.getElementById(tab.dataset.panel);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => choose(tab));
}
list.addEventListener('keydown', (event) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
  choose(next);
  next.focus();
});
choose(tabs[0]);
