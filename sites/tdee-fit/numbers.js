// The results that this browser keeps, so that they are still there after another page or another day. The dashboard shows them.
// They have what somebody typed about their body, so they never leave the device: not to the account, not to the badges, not in an address.
import { calculateTdee, convertMeasurements } from "/calculator.js";

const KEY = "tdee-numbers"; // { v: 1, days: [{ day, age, height, weight, sex, units, activity }], cleared }. One result for each day.
const MOST = 1000;
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
export const shorten = (value) => String(Number(value.toFixed(1)));

const today = () => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
};
/** Throws when it can't be read, or when a newer version of the site wrote it. Then nothing is written over it. */
function open() {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{"v":1,"days":[]}');
  if (saved?.v !== 1 || !Array.isArray(saved.days)) throw new Error("The saved results can’t be read");
  return saved;
}
const write = (saved) => localStorage.setItem(KEY, JSON.stringify(saved));
function usable(one) {
  try { return /^\d{4}-\d\d-\d\d$/.test(one.day) && Number.isFinite(calculateTdee(one).maintenance); } catch { return false; }
}

/** The saved results, oldest first. `latest` is what the form starts with, unless somebody cleared it. */
export function kept() {
  try {
    const saved = open();
    const days = saved.days.filter(usable).toSorted((a, b) => (a.day < b.day ? -1 : 1));
    return { days, latest: saved.cleared ? undefined : days.at(-1), broken: false };
  } catch { return { days: [], broken: true }; }
}
/** False when this browser keeps nothing. The result is then only on the page. */
export function keep(input) {
  try {
    const { cleared: _, ...saved } = open();
    const day = today();
    write({ ...saved, days: [...saved.days.filter((one) => one?.day !== day), { day, ...input }].slice(-MOST) });
    return true;
  } catch (error) { console.warn(error); return false; }
}
/** The form stays empty next time. The results stay on the dashboard, where deleting them asks first. */
export function startEmpty() {
  try {
    const saved = open();
    if (saved.days.length) write({ ...saved, cleared: true });
    return saved.days.length > 0;
  } catch { return false; }
}
export const forgetAll = () => localStorage.removeItem(KEY);
export const onChange = (then) => addEventListener("storage", ({ key }) => { if (key === KEY || key === null) then(); });

export const calories = (value) => whole.format(value);
export function weightIn(one, units) { return convertMeasurements(one, one.units, units).weight; }
export function describe({ age, height, weight, sex, units }) {
  // Round before splitting, or 5 ft 11.96 in would read as 5 ft 12 in.
  const inches = Math.round(height * 10) / 10;
  const size = units === "metric"
    ? `${shorten(height)} cm, ${shorten(weight)} kg`
    : `${Math.floor(inches / 12)} ft ${shorten(inches % 12)} in, ${shorten(weight)} lb`;
  return `Age ${age}, ${size}, ${sex}`;
}

const at = (id) => document.getElementById(id);
/** Fills in the label Energy Facts. The start page and the dashboard have the same one. */
export function fillLabel(input, own) {
  const result = calculateTdee(input);
  const range = ([low, high]) => `${whole.format(low)}–${whole.format(high)} g`;
  const text = {
    "maintenance-value": whole.format(result.maintenance),
    "resting-value": `${whole.format(result.resting)} kcal`,
    "activity-value": `${whole.format(result.activityEnergy)} kcal`,
    "factor-value": `× ${result.factor}`,
    "margin-value": `${whole.format(result.maintenance * 0.9)}–${whole.format(result.maintenance * 1.1)} kcal`,
    "protein-value": range(result.macroRanges.protein),
    "carbohydrate-value": range(result.macroRanges.carbohydrate),
    "fat-value": range(result.macroRanges.fat),
    "result-tag": own ? "Your estimate" : "Example",
    "result-person": describe(input),
  };
  for (const [id, value] of Object.entries(text)) at(id).textContent = value;
  at("result-tag").classList.toggle("mine", own);
  at("result-actions").hidden = !own;
  at("copy-status").textContent = "";
}
function summary() {
  const text = (id) => at(id).textContent;
  return [
    `TDEE estimate: ${text("maintenance-value")} kcal a day (${text("margin-value")} if it is 10% off)`,
    text("result-person"),
    `Resting energy: ${text("resting-value")}, activity multiplier ${text("factor-value")}`,
    `Reference ranges: protein ${text("protein-value")}, carbohydrate ${text("carbohydrate-value")}, fat ${text("fat-value")}`,
    "Mifflin-St Jeor equation. An estimate, not medical advice. https://tdeefit.com/",
  ].join("\n");
}
// badges.js listens. It gets what somebody did, never a measurement or a result.
export const did = (...what) => dispatchEvent(new CustomEvent("tdee-did", { detail: what }));

at("copy-result").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(summary());
    at("copy-status").textContent = "Copied";
    did("did:copy");
  } catch {
    at("copy-status").textContent = "Your browser didn’t allow copying. You can print it instead.";
  }
});
at("print-result").addEventListener("click", () => { did("did:print"); print(); });
