import { ACTIVITY_LEVELS, calculateTdee, CalculationInputError, convertMeasurements } from "/calculator.js";
import { calories, did, fillLabel, keep, kept, shorten, startEmpty } from "/numbers.js";

const $ = (id) => document.getElementById(id);
const form = $("calculator-form");
const error = $("form-error");
const example = { age: 30, height: 175, weight: 75, sex: "male", units: "metric", activity: "moderate" };
let units = "metric";
let followsForm = false;

// Nothing on this page sends measurements. numbers.js keeps them in this browser when somebody presses Calculate.
function read() {
  const value = (id) => $(id).valueAsNumber;
  const inches = value("height-in");
  return {
    age: value("age"),
    height: units === "metric" ? value("height-cm") : value("height-ft") * 12 + (Number.isNaN(inches) ? 0 : inches),
    weight: value("weight"),
    sex: form.elements.sex.value,
    units,
    activity: $("activity").value,
  };
}

function show(input, own) {
  fillLabel(input, own);
  $("clear-status").hidden = true;
  const highest = calculateTdee({ ...input, activity: "active" }).maintenance;
  for (const level of Object.keys(ACTIVITY_LEVELS)) {
    const { maintenance } = calculateTdee({ ...input, activity: level });
    const row = $(`level-${level}`);
    row.classList.toggle("on", level === input.activity);
    row.querySelector("strong").textContent = calories(maintenance);
    row.querySelector("i").style.setProperty("--w", `${(maintenance / highest) * 100}%`);
  }
  $("levels-note").textContent = own ? "Your numbers at each activity level." : "The example person at each activity level.";
}

function calculate() {
  error.hidden = true;
  try {
    const input = read();
    show(input, true);
    did("did:calculate", `unit:${input.units}`, `level:${input.activity}`);
    return input;
  } catch (cause) {
    if (!(cause instanceof CalculationInputError)) throw cause;
    show(example, false);
    error.textContent = cause.message;
    error.hidden = false;
    return null;
  }
}

function setUnits(next) {
  if (next !== units) {
    const { height, weight } = read();
    const converted = convertMeasurements({ height, weight }, units, next);
    if (Number.isFinite(converted.weight)) $("weight").value = shorten(converted.weight);
    if (Number.isFinite(converted.height)) {
      if (next === "metric") $("height-cm").value = shorten(converted.height);
      else {
        const inches = Math.round(converted.height * 10) / 10;
        $("height-ft").value = String(Math.floor(inches / 12));
        $("height-in").value = shorten(inches % 12);
      }
    }
    units = next;
  }
  const metric = units === "metric";
  $("metric-height").hidden = !metric;
  $("imperial-height").hidden = metric;
  $("height-cm").disabled = !metric;
  $("height-ft").disabled = $("height-in").disabled = metric;
  $("weight-unit").textContent = metric ? "kg" : "lb";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  followsForm = true;
  const input = calculate();
  if (!input) return;
  // The result belongs on the dashboard, with everything else (the owner, 2026-12-30). A browser that keeps nothing shows it here.
  if (keep(input)) location.assign("/dashboard");
  else if (matchMedia("(max-width: 860px)").matches) $("results").scrollIntoView();
});
// Name the radio groups only after native submission is stopped.
for (const group of ["units", "sex"]) {
  for (const radio of form.querySelectorAll(`[data-testid^="${group}-"]`)) radio.name = group;
}
form.addEventListener("input", (event) => {
  if (event.target.name === "units") setUnits(event.target.value);
  error.hidden = true;
  if (!followsForm) return;
  // After the first calculation the result follows the form. While the form is incomplete, the example is back.
  if (form.checkValidity()) calculate();
  else show(example, false);
});
form.addEventListener("reset", () => queueMicrotask(() => {
  if (followsForm) did("did:clear");
  followsForm = false;
  units = "metric";
  setUnits("metric");
  error.hidden = true;
  show(example, false);
  $("clear-status").hidden = !startEmpty();
}));

/** Puts the last result back, in the form too. */
function restore({ age, height, weight, sex, units: system, activity }) {
  units = system;
  $("age").value = String(age);
  $("weight").value = shorten(weight);
  if (system === "metric") $("height-cm").value = shorten(height);
  else {
    const inches = Math.round(height * 10) / 10;
    $("height-ft").value = String(Math.floor(inches / 12));
    $("height-in").value = shorten(inches % 12);
  }
  form.elements.units.value = system;
  form.elements.sex.value = sex;
  $("activity").value = activity;
  $("eligibility").checked = true; // Nothing is kept without it.
  setUnits(system);
  followsForm = true;
  show(read(), true);
  did(`unit:${system}`, `level:${activity}`);
}

const { latest } = kept();
if (latest) restore(latest);
else {
  // A browser can restore the form after a reload.
  units = form.elements.units.value;
  setUnits(units);
  show(example, false);
}
