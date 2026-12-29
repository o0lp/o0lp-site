import { THEMES } from "/themes.js";

const root = document.documentElement;
const usual = "storm"; // Also in build.mjs, so that it shows without a script.
const bare = THEMES[0].id; // Its colors are in styles.css.
const color = document.querySelector('meta[name="theme-color"]');
let dialog;

function use(id, keep) {
  const theme = THEMES.find((one) => one.id === id) ?? THEMES.find((one) => one.id === usual);
  if (theme.id === bare) delete root.dataset.theme; else root.dataset.theme = theme.id;
  if (color) color.content = theme.colors[0];
  if (!keep) return;
  try {
    if (theme.id === usual) localStorage.removeItem("tdee-theme"); else localStorage.setItem("tdee-theme", theme.id);
  } catch { /* Then the theme lasts until the page closes. */ }
  const dark = getComputedStyle(root).colorScheme === "dark";
  dispatchEvent(new CustomEvent("tdee-did", { detail: [`theme:${theme.id}`, `group:${theme.group}`, ...(dark ? ["did:dark"] : [])] }));
}

function element(tag, properties = {}, ...children) {
  const made = Object.assign(document.createElement(tag), properties);
  made.append(...children);
  return made;
}

function make() {
  const close = element("button", { type: "button", textContent: "Done" });
  close.dataset.testid = "themes-done";
  close.addEventListener("click", () => dialog.close());
  const form = element("form");
  form.dataset.testid = "themes-form";
  for (const group of new Set(THEMES.map((theme) => theme.group))) {
    const swatches = element("div", { className: "swatches" });
    for (const { id, name, colors } of THEMES.filter((theme) => theme.group === group)) {
      const input = element("input", { type: "radio", name: "theme", value: id });
      input.dataset.testid = `theme-${id}`;
      const label = element("label", { className: "swatch" }, input, element("span", { textContent: name }));
      ["a", "b", "c", "d"].forEach((part, index) => label.style.setProperty(`--${part}`, colors[index]));
      swatches.append(label);
    }
    form.append(element("fieldset", {}, element("legend", { textContent: group }), swatches));
  }
  form.addEventListener("change", ({ target }) => use(target.value, true));
  const title = element("h2", { id: "themes-title", textContent: "Pick a theme" });
  const header = element("header", {}, title, close);
  header.dataset.testid = "themes-header";
  dialog = element("dialog", { className: "themes" }, header, form);
  dialog.dataset.testid = "themes";
  dialog.setAttribute("aria-labelledby", "themes-title");
  dialog.addEventListener("click", ({ target }) => { if (target === dialog) dialog.close(); });
  document.body.append(dialog);
}

use(root.dataset.theme ?? bare, false);
// Another tab may have picked one.
addEventListener("storage", ({ key, newValue }) => { if (key === "tdee-theme" || key === null) use(newValue ?? usual, false); });
document.querySelector('[data-testid="theme-button"]').addEventListener("click", () => {
  if (!dialog) make();
  dialog.querySelector(`[value="${root.dataset.theme ?? bare}"]`).checked = true;
  dialog.showModal();
});
