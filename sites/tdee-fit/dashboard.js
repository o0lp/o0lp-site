// The page that somebody lands on after calculating: their numbers, and every feature. It reads what numbers.js keeps, and asks no server.
import { BADGES } from "/badge-list.js";
import { ACTIVITY_LEVELS, calculateTdee } from "/calculator.js";
import { calories, did, fillLabel, forgetAll, kept, onChange, shorten, weightIn } from "/numbers.js";

const at = (id) => document.getElementById(id);
const date = (day, options = { month: "short", day: "numeric", year: "numeric" }) => new Date(`${day}T12:00`).toLocaleDateString("en-US", options);
const LEVELS = { sedentary: "Mostly sitting", light: "Light", moderate: "Regular", active: "Active" };

function make(tag, { testid, ...attributes } = {}, ...children) {
  const made = tag === "svg" || tag.startsWith("svg:") ? document.createElementNS("http://www.w3.org/2000/svg", tag.replace("svg:", "")) : document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
  if (testid) made.dataset.testid = testid;
  made.append(...children);
  return made;
}

/** A line through one number for each day. The table below has the same numbers. */
function graph(id, title, points, say) {
  const [width, height, left, right, top, bottom] = [520, 220, 52, 16, 14, 30];
  const times = points.map(({ day }) => Date.parse(`${day}T12:00Z`));
  const values = points.map(({ value }) => value);
  const space = Math.max((Math.max(...values) - Math.min(...values)) * 0.15, Math.max(...values) * 0.01);
  const [low, high] = [Math.min(...values) - space, Math.max(...values) + space];
  const x = (time) => left + ((time - times[0]) / (times.at(-1) - times[0])) * (width - left - right);
  const y = (value) => top + ((high - value) / (high - low)) * (height - top - bottom);
  const svg = make("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": `${title}: ${say(values[0])} on ${date(points[0].day)}, ${say(values.at(-1))} on ${date(points.at(-1).day)}. The table below has every day.` });
  for (const value of [low + space, (low + high) / 2, high - space]) {
    svg.append(make("svg:line", { class: "grid", x1: left, x2: width - right, y1: y(value), y2: y(value) }), make("svg:text", { x: left - 8, y: y(value) + 5, "text-anchor": "end" }, high - low < 6 ? shorten(value) : calories(value)));
  }
  svg.append(make("svg:text", { x: left, y: height - 6 }, date(points[0].day)), make("svg:text", { x: width - right, y: height - 6, "text-anchor": "end" }, date(points.at(-1).day)));
  svg.append(make("svg:polyline", { class: "line", points: points.map(({ value }, index) => `${x(times[index])},${y(value)}`).join(" ") }));
  if (points.length <= 40) for (const [index, { value }] of points.entries()) svg.append(make("svg:circle", { class: "dot", cx: x(times[index]), cy: y(value), r: 5 }));
  const mark = make("svg:circle", { class: "dot now", r: 7, visibility: "hidden" });
  const cross = make("svg:line", { class: "cross", y1: top, y2: height - bottom, visibility: "hidden" });
  svg.append(cross, mark);
  const newest = `${date(points.at(-1).day)}: ${say(values.at(-1))}`;
  const told = make("p", { class: "told", "aria-hidden": "true", testid: `graph-${id}-told` }, newest);
  svg.addEventListener("pointermove", ({ clientX }) => {
    const box = svg.getBoundingClientRect();
    const where = ((clientX - box.left) / box.width) * width;
    const near = times.reduce((best, time, index) => (Math.abs(x(time) - where) < Math.abs(x(times[best]) - where) ? index : best), 0);
    for (const [name, value] of [["cx", x(times[near])], ["cy", y(values[near])], ["visibility", "visible"]]) mark.setAttribute(name, value);
    for (const [name, value] of [["x1", x(times[near])], ["x2", x(times[near])], ["visibility", "visible"]]) cross.setAttribute(name, value);
    told.textContent = `${date(points[near].day)}: ${say(values[near])}`;
  });
  svg.addEventListener("pointerleave", () => { for (const one of [mark, cross]) one.setAttribute("visibility", "hidden"); told.textContent = newest; });
  return make("figure", { testid: `graph-${id}` }, make("figcaption", {}, title), told, svg);
}

function draw() {
  const { days, broken } = kept();
  const last = days.at(-1);
  at("dash-none").hidden = !!last || broken;
  at("dash-broken").hidden = !broken;
  at("dash-some").hidden = at("dash-label").hidden = at("history").hidden = !last;
  at("delete-results").hidden = !last && !broken;
  if (!last) return;
  fillLabel(last, true);
  const unit = last.units === "metric" ? "kg" : "lb";
  const weight = (one) => weightIn(one, last.units);
  at("dash-when").textContent = `You use about ${calories(calculateTdee(last).maintenance)} calories a day. Calculated on ${date(last.day)}.`;
  at("tile-weight").textContent = `${shorten(weight(last))} ${unit}`;
  // Only what changed, without saying whether that is good.
  const change = Number(shorten(weight(last) - weight(days[0])));
  at("tile-weight-note").textContent = days.length < 2 ? "Your first result" : `${change ? `${change > 0 ? "+" : "−"}${Math.abs(change)} ${unit}` : "The same"} since ${date(days[0].day)}`;
  at("tile-activity").textContent = LEVELS[last.activity];
  at("tile-activity").title = ACTIVITY_LEVELS[last.activity].label;
  at("tile-days").textContent = String(days.length);

  at("history-note").textContent = days.length < 2 ? "Calculate again on another day, and a graph shows how your numbers move. Each day keeps its last result." : "Each day keeps its last result.";
  at("graphs").replaceChildren(...(days.length < 2 ? [] : [
    graph("weight", `Weight in ${unit}`, days.map((one) => ({ day: one.day, value: weight(one) })), (value) => `${shorten(value)} ${unit}`),
    graph("calories", "Calories to stay at this weight", days.map((one) => ({ day: one.day, value: calculateTdee(one).maintenance })), (value) => `${calories(value)} kcal`),
  ]));
  at("history-rows").replaceChildren(...days.toReversed().map((one) => {
    const { resting, maintenance } = calculateTdee(one);
    return make("tr", {}, make("th", { scope: "row" }, date(one.day)), ...[`${shorten(weight(one))} ${unit}`, LEVELS[one.activity], calories(resting), calories(maintenance)].map((text) => make("td", {}, text)));
  }));
}

function countBadges() {
  let earned = {};
  try { earned = JSON.parse(localStorage.getItem("tdee-badges"))?.earned ?? {}; } catch { /* /badges says what is wrong. */ }
  at("tile-badges").textContent = `${BADGES.filter(({ id }) => earned[id]).length} of ${BADGES.length}`;
}

const sure = at("delete-sure");
at("delete-results").addEventListener("click", () => sure.showModal());
at("delete-no").addEventListener("click", () => sure.close());
at("delete-yes").addEventListener("click", () => {
  forgetAll();
  sure.close();
  draw();
  at("delete-status").textContent = "Your results are deleted.";
});

draw();
countBadges();
// Only that somebody was here, never a number.
const { length } = kept().days;
if (length) did("did:dashboard", ...(length > 1 ? ["did:graphs"] : []));
onChange(draw);
addEventListener("tdee-badges", countBadges);
