// The optional account on /account. It keeps the badges of this site and the points, themes and some badges of the app together.
// The app reads and writes the same text, so its fields never change their meaning. See docs/accounts.md.
// badges.js loads this file, and only for somebody who opened /account or has signed in. Nothing here asks anybody to sign in.
const BADGES = "tdee-badges";
const ACCOUNT = "tdee-account"; // { id, ways, at, mark, shown, app }
const OWNER = "tdee-owner"; // Whose badges these are. It stays after signing out, so that a second person here doesn't get them.
const ASIDE = "tdee-aside-"; // What somebody else in this browser had. It comes back when they do.
const NUMBERS = "tdee-numbers"; // The results of the calculator. They never go into the account, but they change owner with the badges.
const ENDED = "tdee-ended"; // A sign-in that ended by itself, until somebody signs in again or puts the line about it away.
const REST = 60_000; // More than once a minute would only cost the server.
const OFTEN = 10 * REST;
const NAMES = { apple: "Apple", google: "Google" };
const KEPT = "Your badges are still here.";

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const strings = (list) => (Array.isArray(list) ? list.filter((one) => typeof one === "string") : []);
/** Throws when what is saved can't be read. Then nothing is brought together, and nothing is written over it. */
function read(key) {
  const saved = JSON.parse(localStorage.getItem(key) ?? "null");
  if (saved !== null && typeof saved !== "string" && !isRecord(saved)) throw new Error(`${key} can’t be read`);
  return saved;
}
const write = (key, value) => (value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)));
const badges = () => read(BADGES) ?? {};
function saveBadges(next) {
  write(BADGES, next);
  // badges.js shows what is there now, as it does when another tab changed it.
  dispatchEvent(new StorageEvent("storage", { key: BADGES }));
}

const web = (earned) => Object.fromEntries(Object.entries(isRecord(earned) ? earned : {}).filter(([id, day]) => id.startsWith("web-") && /^\d{4}-\d\d-\d\d$/.test(day)).sort(([a], [b]) => (a < b ? -1 : 1)));
const mark = ({ earned, shown }) => JSON.stringify([web(earned), strings(shown)]);
/** Everything that either has. Fields that only the app uses stay as they are. */
function join(own, theirs, changedHere) {
  const earned = { ...theirs.earned };
  for (const [id, day] of Object.entries(own.earned)) if (!earned[id] || day < earned[id]) earned[id] = day;
  const shown = strings(theirs.shown);
  // The card that was changed last wins: this one only if somebody changed it here.
  return { ...theirs, v: 1, earned, shown: shown.length && !changedHere ? shown : own.shown };
}
function readSaved(text) {
  const saved = JSON.parse(text);
  // Written by a newer version. It is never replaced by something older.
  if (!isRecord(saved) || saved.v !== 1) throw new Error("This page can’t read what the account has");
  return { ...saved, earned: isRecord(saved.earned) ? saved.earned : {} };
}

let mine = null;
try { mine = read(ACCOUNT); } catch (error) { console.warn(error); }
let told = "";
let busy = false;
let draw = () => {};
const at = (id) => document.querySelector(`[data-testid="${id}"]`);
const box = at("account");
const say = (text) => { told = text; draw(); };
function remember(next) {
  mine = next;
  write(ACCOUNT, next);
  document.documentElement.toggleAttribute("data-signed-in", !!next);
  if (next) write(ENDED, null);
  tell();
  draw();
}
/** `text` says why, when nobody asked for it. */
function forget(text) { told = text; write(ENDED, text ? "yes" : null); remember(null); }

/** Says at the top of the page that a sign-in ended by itself. The owner didn't see it in another game for a day (2026-12-30). /account says it below its buttons. */
function tell() {
  const line = document.querySelector(".ended");
  let ended = false;
  try { ended = !mine && read(ENDED) !== null; } catch (error) { console.warn(error); }
  if (!ended || box) { line?.remove(); return; }
  if (line) return;
  const part = (tag, id, text, more) => { const made = Object.assign(document.createElement(tag), { textContent: text, ...more }); if (id) made.dataset.testid = id; return made; };
  const made = part("p", "signed-out", "", { className: "wrap ended" });
  made.append(part("span", "", `You were signed out. ${KEPT}`), part("a", "signed-out-in", "Sign in", { href: "/account" }), part("button", "signed-out-close", "Not now", { type: "button", onclick: () => { write(ENDED, null); tell(); document.querySelector('[data-testid="nav-account"]')?.focus(); } }));
  document.querySelector(".top").after(made);
}

async function ask(path, method = "GET", body) {
  const response = await fetch(`/api/${path}`, { method, body, cache: "no-store", signal: AbortSignal.timeout(20_000), headers: body ? { "content-type": "application/json" } : {} });
  // 404: accounts are switched off for now.
  if (response.status >= 500 || [404, 429].includes(response.status)) throw new Error(`The account answered ${response.status}`);
  return { status: response.status, data: await response.json() };
}

/** Asks whose account it is. False when nobody is signed in any more. */
async function whoAmI() {
  const owner = read(OWNER);
  const { status, data } = await ask(typeof owner === "string" ? `me?was=${encodeURIComponent(owner)}` : "me");
  if (status === 401) { forget(mine ? `You were signed out. ${KEPT}` : ""); return false; }
  // Any other answer is a server in trouble. It says nothing about who is signed in.
  if (status !== 200) throw new Error(`The account answered ${status}`);
  // The account from before can be deleted, maybe on another device. Nobody could ever sign in to it again, so what is here goes into the new one.
  if (typeof owner === "string" && owner !== data.id && !data.gone) {
    // Another person signed in here. Their badges don't mix with the ones from before, which wait for their owner.
    const before = badges();
    write(`${ASIDE}${owner}`, before);
    saveBadges({ off: before.off, quiet: before.quiet, told: before.told, ...read(`${ASIDE}${data.id}`) });
    write(`${ASIDE}${data.id}`, null);
    // Nobody sees the weight of somebody else. The text is moved as it is, because only numbers.js knows what is in it.
    const move = (from, to) => { const text = localStorage.getItem(from); if (text === null) localStorage.removeItem(to); else localStorage.setItem(to, text); localStorage.removeItem(from); };
    move(NUMBERS, `${NUMBERS}-${owner}`);
    move(`${NUMBERS}-${data.id}`, NUMBERS);
    dispatchEvent(new StorageEvent("storage", { key: NUMBERS }));
  }
  write(OWNER, data.id);
  remember({ at: 0, mark: "", shown: [], app: 0, ...(mine?.id === data.id && mine), id: data.id, ways: data.ways });
  return true;
}

let running = null;
const bring = () => (running ??= (async () => {
  for (let tries = 0; tries < 4 && mine; tries += 1) {
    const { status, data } = await ask("save");
    if (status === 401) { forget(`You were signed out. ${KEPT}`); return; }
    if (status !== 200) throw new Error(`The account answered ${status}`);
    const theirs = data.text ? readSaved(data.text) : null;
    const state = badges();
    const own = { v: 1, earned: web(state.earned), shown: strings(state.shown) };
    const next = theirs ? join(own, theirs, JSON.stringify(own.shown) !== JSON.stringify(mine.shown)) : own;
    if (mark(next) !== mark(own)) saveBadges({ ...state, earned: { ...state.earned, ...web(next.earned) }, shown: next.shown });
    if (!theirs || mark(next) !== mark(theirs)) {
      const sent = await ask(`save?version=${Number(data.version)}`, "PUT", JSON.stringify(next));
      if (sent.status === 409) continue; // Another device was faster.
      if (sent.status !== 200) throw new Error(`The account answered ${sent.status}`);
    }
    remember({ ...mine, at: Date.now(), mark: mark(next), shown: next.shown, app: Object.keys(next.earned).filter((id) => !id.startsWith("web-")).length });
    later();
    return;
  }
  if (mine) throw new Error("Other devices kept changing the account");
})().finally(() => { running = null; }));

let timer;
/** Asks soon after a change, and otherwise now and then. */
function later() {
  clearTimeout(timer);
  if (!mine) return;
  let changed;
  try { changed = mark(badges()) !== mine.mark; } catch (error) { console.warn(error); return; }
  // Both ways, because a clock that was ahead and is right again would make it wait until that time.
  const age = Math.abs(Date.now() - mine.at);
  if (!changed && age < OFTEN) return;
  timer = setTimeout(() => bring().catch((error) => { console.warn(error); if (mine) mine.at = Date.now(); }), changed ? Math.max(4000, REST - age) : 1000);
}

/** Runs what somebody chose: one thing at a time, and always with an end. */
async function during(work) {
  if (busy) return;
  busy = true;
  say("");
  let text;
  try { text = await work(); } catch (error) { console.warn(error); text = "That didn’t work. Check your connection and try again. Nothing is lost in this browser."; }
  busy = false;
  say(text);
}
const ENDS = {
  canceled: () => "",
  taken: (way) => `That ${NAMES[way]} sign-in already has an account of its own. Sign out here and sign in with it, or delete that account first.`,
  failed: (way) => `${NAMES[way]} didn’t finish the sign-in. Try again in a minute.`,
};
async function welcome(added, way) {
  if (!(await whoAmI())) return "The sign-in didn’t last. Allow cookies for this site and try again.";
  await bring();
  return added ? `You can now also sign in with ${NAMES[way]}.` : "You’re signed in. Your badges now follow you.";
}
const signOut = () => during(async () => {
  await bring().catch(console.warn);
  // Only the server can take the cookie away.
  await ask("sign-out", "POST");
  forget("");
  return `You’re signed out. ${KEPT}`;
});
const remove = () => during(async () => {
  const { status } = await ask("me", "DELETE");
  if (status === 200) write(OWNER, null);
  forget("");
  return status === 200 ? "The account and everything in it are deleted. The badges in this browser stay." : "You were signed out before. Sign in again to delete the account.";
});

const SIGNS = {
  apple: '<path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>',
  google: '<path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/>',
};
if (box) {
  for (const way of ["apple", "google"]) {
    const button = at(`sign-in-${way}`);
    const sign = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sign.setAttribute("viewBox", way === "google" ? "0 0 48 48" : "0 0 24 24");
    sign.setAttribute("aria-hidden", "true");
    sign.innerHTML = SIGNS[way];
    button.prepend(sign);
    button.addEventListener("click", () => { location.href = `/api/sign-in/${way}${mine ? "?add" : ""}`; });
  }
  const sure = at("account-sure");
  // The owner had both ways and thought of two sign-ins, of which one button ended both without a word (2026-12-30).
  const leave = at("sign-out-sure");
  at("sign-out").addEventListener("click", () => {
    at("sign-out-ways").textContent = mine.ways.length > 1 ? "This is one sign-in, also with two ways in. Google and Apple both stay connected to your account, and either one brings you back." : `To come back, use ${NAMES[mine.ways[0]]} again.`;
    leave.showModal();
  });
  at("sign-out-sure-yes").addEventListener("click", () => { leave.close(); signOut(); });
  at("sign-out-sure-no").addEventListener("click", () => leave.close());
  at("delete-account").addEventListener("click", () => sure.showModal());
  at("account-sure-yes").addEventListener("click", () => { sure.close(); remove(); });
  at("account-sure-no").addEventListener("click", () => sure.close());
  draw = () => {
    const held = box.contains(document.activeElement) && document.activeElement;
    at("account-out").hidden = !!mine;
    at("account-in").hidden = at("account-end").hidden = !mine;
    at("account-ways").textContent = mine ? `${mine.ways.length > 1 ? "You can sign in with Google or Apple. Both open this one account, so use whichever is easier." : `You sign in with ${NAMES[mine.ways[0]]}.`} Your badges follow you.${mine.app ? ` You also have ${mine.app} badge${mine.app > 1 ? "s" : ""} from the app, which shows them.` : ""}` : "";
    at("account-second").hidden = !mine || mine.ways.length > 1;
    if (mine) {
      const [first, other] = mine.ways[0] === "apple" ? ["Apple", "Google"] : ["Google", "Apple"];
      at("account-also").textContent = `Also use ${other} (optional)`;
      at("account-why").textContent = `This doesn’t make a second account. ${other} then opens this same one, so you can use ${first} on one device and ${other} on another, and still get in if you lose one of them.`;
    }
    for (const way of ["apple", "google"]) { at(`sign-in-${way}`).hidden = !!mine?.ways.includes(way); at(`sign-in-${way}`).disabled = busy; }
    at("sign-out").disabled = at("delete-account").disabled = busy;
    at("account-told").textContent = busy ? "One moment…" : told;
    // Whoever uses a keyboard keeps their place when the button they pressed goes away.
    if (held && (held.disabled || !held.offsetParent)) document.getElementById("account").focus({ preventScroll: true });
  };
  try { if (!mine && read(ENDED) !== null) told = `You were signed out. ${KEPT}`; } catch (error) { console.warn(error); }
  draw();
} else tell();

addEventListener("tdee-badges", later);
document.addEventListener("visibilitychange", () => { if (!document.hidden) later(); });
const [, result, way] = location.hash.match(/^#(signed-in|added|taken|canceled|failed)-(google|apple)$/) ?? [];
if (box && result) {
  history.replaceState(null, "", location.pathname + location.search);
  document.getElementById("account").scrollIntoView({ block: "center" });
  during(async () => (result === "signed-in" || result === "added" ? welcome(result === "added", way) : ENDS[result](way)));
} else later();
