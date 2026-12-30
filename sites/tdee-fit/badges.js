// Badges for using this site. They stay in this browser, under "tdee-badges". Only somebody who signs in sends them, with account.js.
// Nothing about a body or a result is kept: units and activity levels are only counted while the page is open.
import { BADGES, GROUPS } from "/badge-list.js";
import { THEMES } from "/themes.js";

const KEY = "tdee-badges";
const ROOM = 3; // on the card
const NEWEST = Math.max(...BADGES.map(({ set }) => set));
const LEVELS = ["Bronze", "Silver", "Gold", "Platinum", "Legend"];
const strings = (list) => (Array.isArray(list) ? list.filter((one) => typeof one === "string") : []);
const day = () => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
};
const open = new Set(); // what counts only until the page closes
let broken = false;

/** What is saved, read again each time, because another tab may have added something. */
function read() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
    broken = saved !== null && (typeof saved !== "object" || Array.isArray(saved));
  } catch { broken = true; }
  if (broken || !saved) saved = {};
  const earned = saved.earned && typeof saved.earned === "object" ? saved.earned : {};
  // Anything unknown stays, because a newer version of the site may have written it.
  return { ...saved, earned, had: strings(saved.had), shown: strings(saved.shown), fresh: strings(saved.fresh), told: Number.isInteger(saved.told) ? saved.told : NEWEST };
}
const have = ({ earned }) => BADGES.filter(({ id }) => earned[id]);
function countOf(state, { counts, group }) {
  // Every theme of one group.
  if (counts.startsWith("all:")) return Number(THEMES.every(({ id, group }) => group !== counts.slice(4) || state.had.includes(`theme:${id}`)));
  if (counts === "badges") return have(state).filter((badge) => badge.counts !== "badges").length;
  const all = [...new Set([...state.had, ...open])];
  return all.filter((one) => (counts.includes(":") ? one === counts : one.startsWith(`${counts}:`))).length;
}
/** The best ones, until somebody chooses. */
function onCard(state) {
  const mine = have(state);
  const chosen = state.shown.map((id) => mine.find((badge) => badge.id === id)).filter(Boolean);
  return chosen.length ? chosen.slice(0, ROOM) : mine.toSorted((a, b) => b.level - a.level).slice(0, ROOM);
}

function save(state) {
  // A save that can't be read is never written over.
  if (!broken) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { broken = true; }
  tell();
  page?.();
  dispatchEvent(new Event("tdee-badges"));
}
/** Notes what somebody did. What starts with "unit:" or "level:" is never saved. */
function note(...what) {
  const state = read();
  if (broken) return;
  const before = JSON.stringify(state);
  for (const one of what) {
    if (/^(unit|level):/.test(one)) open.add(one);
    else if (!state.had.includes(one)) state.had.push(one);
  }
  for (let more = true; more;) {
    more = false;
    for (const badge of BADGES) {
      if (state.earned[badge.id] || countOf(state, badge) < badge.need) continue;
      state.earned[badge.id] = day();
      state.fresh.push(badge.id);
      more = true;
    }
  }
  if (JSON.stringify(state) !== before) save(state);
}

function element(tag, { testid, ...properties } = {}, ...children) {
  const made = Object.assign(document.createElement(tag), properties);
  if (testid) made.dataset.testid = testid;
  made.append(...children);
  return made;
}
const picture = ({ id }, alt = "") => element("img", { src: `/badges/${id}.webp`, alt, width: 88, height: 88 });

/** One line at the end of the page. It covers nothing, and has no picture, because fetching one would tell the server what somebody earned. */
function tell() {
  const state = read();
  const link = document.querySelector('[data-testid="nav-badges"]');
  if (link) link.hidden = !!state.off;
  document.querySelector(".badge-news")?.remove();
  if (state.off || state.quiet || document.querySelector("[data-badges]")) return;
  const fresh = state.fresh.map((id) => BADGES.find((badge) => badge.id === id)).filter(Boolean);
  const added = BADGES.filter(({ set }) => set > state.told).length;
  if (!fresh.length && !added) return;
  const text = fresh.length > 2 ? `New badges: ${fresh.at(-1).name} and ${fresh.length - 1} more`
    : fresh.length ? `New badge${fresh.length > 1 ? "s" : ""}: ${fresh.map(({ name }) => name).join(" and ")}`
      : `There ${added > 1 ? `are ${added} new badges` : "is a new badge"} to earn`;
  const close = element("button", { type: "button", textContent: "Not now", testid: "badge-news-close" });
  close.addEventListener("click", () => looked());
  const line = element("aside", { className: "badge-news", testid: "badge-news", ariaLabel: "Badges" },
    // Somebody who comes back gets some of the new ones at once, and still has to hear that there are more.
    element("p", { role: "status", textContent: fresh.length && added > fresh.length ? `${text}. ${added} badges are new on this site` : text }),
    element("a", { href: "/badges", textContent: "See it", testid: "badge-news-open" }), close);
  document.querySelector("footer").before(line);
}
function looked() {
  const state = read();
  if (state.fresh.length || state.told < NEWEST) save({ ...state, fresh: [], told: NEWEST });
}

/** The page with all badges. The build writes the list into it, so this only fills in what somebody has. */
const page = document.querySelector("[data-badges]") && (() => {
  const at = (id) => document.querySelector(`[data-testid="${id}"]`);
  const said = at("badges-told");
  const sure = at("badges-sure");
  let yes;
  for (const [id, key, title, text] of [
    ["badges-on", "off", "Turn badges off?", "You won’t see them any more. They still count, so nothing is lost when you turn them on again here."],
    ["badges-tell", "quiet", "Turn these messages off?", "You still get badges, and find them on this page. You can turn this on again here."],
  ]) {
    at(id).addEventListener("change", ({ target }) => {
      if (target.checked) { save({ ...read(), [key]: undefined }); return; }
      target.checked = true;
      at("badges-sure-title").textContent = title;
      at("badges-sure-text").textContent = text;
      yes = () => save({ ...read(), [key]: true });
      sure.showModal();
    });
  }
  at("badges-sure-yes").addEventListener("click", () => { yes(); sure.close(); });
  at("badges-sure-no").addEventListener("click", () => sure.close());

  function choose(id) {
    const state = read();
    const now = onCard(state).map((badge) => badge.id);
    if (now.includes(id) && now.length === 1) { said.textContent = "Your card needs one badge. Choose another one first."; return; }
    const next = now.includes(id) ? now.filter((one) => one !== id) : [...now, id].slice(-ROOM);
    said.textContent = "";
    save({ ...state, shown: next });
    note("did:shown");
    at(`badge-show-${id}`).focus();
  }

  at("badges-share").addEventListener("click", async ({ target }) => {
    target.disabled = true;
    said.textContent = "";
    try {
      const file = new File([await draw(read())], "my-badges.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: "My badges on TDEE Fit: https://tdeefit.com/" });
      else {
        const link = element("a", { href: URL.createObjectURL(file), download: file.name });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        said.textContent = "The picture of your card is in your downloads.";
      }
      note("did:shared");
    } catch (error) {
      // Closing the share window isn't a problem.
      if (error.name !== "AbortError") said.textContent = "That didn’t work. Try again in a minute.";
    }
    target.disabled = false;
  });

  return () => {
    const state = read();
    const mine = have(state);
    const best = onCard(state);
    at("badges-on").checked = !state.off;
    at("badges-tell").checked = !state.quiet;
    at("badges-tell").closest("li").hidden = at("badges-all").hidden = at("badges-mine").hidden = !!state.off;
    at("badges-broken").hidden = !broken;
    at("badges-total").textContent = `${mine.length} of ${BADGES.length}`;
    at("badges-share").hidden = !mine.length;
    at("badges-best").replaceChildren(...best.map((badge) => element("figure", {}, picture(badge), element("figcaption", { textContent: badge.name }))));
    at("badges-best").hidden = !mine.length;
    at("badges-none").hidden = !!mine.length;
    for (const { id } of GROUPS) {
      const all = BADGES.filter(({ group }) => group === id);
      at(`badges-count-${id}`).textContent = `${all.filter((badge) => state.earned[badge.id]).length} of ${all.length}`;
    }
    for (const badge of BADGES) {
      const row = at(`badge-${badge.id}`);
      const got = state.earned[badge.id];
      const so = countOf(state, badge);
      row.classList.toggle("have", !!got);
      row.querySelector(".state").textContent = got ? `${LEVELS[badge.level - 1]}. Earned ${new Date(`${got}T12:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
        : `${LEVELS[badge.level - 1]}. ${badge.need > 1 && so ? `${so} of ${badge.need} so far` : "Not yet"}`;
      row.querySelector("button")?.remove();
      if (!got) continue;
      const shown = best.includes(badge);
      const button = element("button", { type: "button", textContent: shown ? "On your card" : "Put on card", testid: `badge-show-${badge.id}` });
      button.setAttribute("aria-pressed", String(shown));
      button.setAttribute("aria-label", `${button.textContent}: ${badge.name}`); // starts with what is on the button, for people who say it
      button.addEventListener("click", () => choose(badge.id));
      row.append(button);
    }
  };
})();

/** The card as a picture. It says how many badges somebody has and nothing about them. */
async function draw(state) {
  const canvas = element("canvas", { width: 1080, height: 1350 });
  const pen = canvas.getContext("2d");
  const style = getComputedStyle(document.documentElement);
  const color = (name) => style.getPropertyValue(name).trim();
  const [ink, paper] = [color("--ink"), color("--paper")];
  await document.fonts.ready;
  const text = (words, x, y, size, { align = "left", weight = 850, most = 880 } = {}) => {
    do pen.font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`; while (pen.measureText(words).width > most && (size -= 2) > 12);
    pen.textAlign = align;
    pen.fillText(words, x, y);
  };
  pen.fillStyle = color("--pear");
  pen.fillRect(0, 0, 1080, 1350);
  pen.fillStyle = ink;
  pen.fillRect(60, 60, 960, 1230);
  pen.fillStyle = paper;
  pen.fillRect(68, 68, 944, 1214);
  pen.fillStyle = ink;
  const line = (y, height) => pen.fillRect(100, y, 880, height);
  text("Badge Facts", 100, 190, 130, { weight: 900 });
  line(222, 5);
  text("Badges", 100, 330, 76, { weight: 900 });
  text(`${have(state).length} of ${BADGES.length}`, 980, 330, 100, { align: "right", weight: 900, most: 560 });
  line(358, 24);
  const best = onCard(state);
  for (const [index, badge] of best.entries()) {
    const x = 540 + (index - (best.length - 1) / 2) * 290;
    const drawing = picture(badge);
    await drawing.decode();
    pen.drawImage(drawing, x - 120, 420, 240, 240);
    text(badge.name, x, 710, 30, { align: "center", weight: 750, most: 270 });
  }
  line(750, 14);
  for (const [index, { id, name }] of GROUPS.entries()) {
    const all = BADGES.filter(({ group }) => group === id);
    const y = 826 + index * 76;
    text(name, 100, y, 42, { most: 600 });
    text(`${all.filter((badge) => state.earned[badge.id]).length} of ${all.length}`, 980, y, 42, { align: "right", weight: 650 });
    line(y + 22, 3);
  }
  text("tdeefit.com", 540, 1236, 40, { align: "center", weight: 750 });
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("No picture"))), "image/png"));
}

// The account is optional. Its code only loads where somebody can sign in, or has.
let signedIn = false;
try { signedIn = ["tdee-account", "tdee-ended"].some((key) => localStorage.getItem(key) !== null); } catch { /* Nothing is saved here. */ }
if (signedIn || document.querySelector('[data-testid="account"]')) import("/account.js").catch(console.warn);

// What counts.
const today = day();
const path = location.pathname.replace(/^\/|\/$/g, "");
// The page of the badges shows what is new, so it has to be drawn before that is marked as seen.
tell();
page?.();
const now = new Date();
const monday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))).toISOString().slice(0, 10);
// Two hours count as early, and one hour for each meal.
const meal = `time:${now.getHours() === 6 ? 5 : now.getHours()}`;
note(`month:${today.slice(0, 7)}`, `week:${monday}`, `year:${today.slice(0, 4)}`, `season:${today.slice(5, 7)}`, `weekday:${now.getDay()}`, ...(BADGES.some(({ counts }) => counts === meal) ? [meal] : []), ...(BADGES.some(({ counts }) => counts === `date:${today.slice(5)}`) ? [`date:${today.slice(5)}`] : []));
if (page) looked();
addEventListener("tdee-did", ({ detail }) => note(...detail, ...(detail.includes("did:calculate") ? [`calcmonth:${today.slice(0, 7)}`] : [])));
addEventListener("storage", ({ key }) => { if (key === KEY || key === null) { tell(); page?.(); } });
document.addEventListener("click", ({ target }) => {
  const link = target.closest?.("a");
  if (link?.matches(".cite a")) note(`cite:${link.hash.slice(1)}`);
  if (link?.matches(".refs a") && link.origin !== location.origin) note("did:source", `study:${link.closest("li").id}`);
});
const article = document.querySelector("main.article");
if (article && !page && !document.querySelector('meta[name="robots"][content*="noindex"]')) {
  new IntersectionObserver(([{ isIntersecting }], watcher) => {
    // A page counts as read when its end comes into view after scrolling.
    if (!isIntersecting) return;
    watcher.disconnect();
    note(`read:${path}`);
  }).observe(article.querySelector(".wrap").lastElementChild);
  // A part is what stands below one heading. It counts when its end was on the screen for a second, so not while somebody scrolls past.
  const ends = new Map();
  const timers = new Map();
  for (const heading of article.querySelectorAll("h2")) {
    let end = heading;
    while (end.nextElementSibling && end.nextElementSibling.tagName !== "H2") end = end.nextElementSibling;
    if (end === heading) continue;
    // The end of a long list is its last line.
    while (/^(OL|UL|DL|DIV|TABLE|TBODY)$/.test(end.tagName) && end.lastElementChild) end = end.lastElementChild;
    ends.set(end, `part:${path}/${heading.id || heading.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
  }
  const parts = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) {
      clearTimeout(timers.get(target));
      if (isIntersecting) timers.set(target, setTimeout(() => { parts.unobserve(target); note(ends.get(target)); }, 1000));
    }
  });
  for (const end of ends.keys()) parts.observe(end);
}
