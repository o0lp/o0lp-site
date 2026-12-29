import { ACTIVITY_LEVELS, calculateTdee, CalculationInputError, convertMeasurements } from "/calculator.js";

const $ = (id) => document.getElementById(id);
const form = $("calculator-form");
const error = $("form-error");
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const shorten = (value) => String(Number(value.toFixed(1)));
const example = { age: 30, height: 175, weight: 75, sex: "male", units: "metric", activity: "moderate" };
let units = "metric";
let followsForm = false;

// badges.js listens. It gets what somebody did, never a measurement or a result.
const did = (...what) => dispatchEvent(new CustomEvent("tdee-did", { detail: what }));

// Measurements are only read here, to calculate. Nothing on this page stores or sends them.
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
  for (const [id, value] of Object.entries(text)) $(id).textContent = value;
  $("result-tag").classList.toggle("mine", own);
  $("result-actions").hidden = !own;
  $("copy-status").textContent = "";

  const highest = calculateTdee({ ...input, activity: "active" }).maintenance;
  for (const level of Object.keys(ACTIVITY_LEVELS)) {
    const { maintenance } = calculateTdee({ ...input, activity: level });
    const row = $(`level-${level}`);
    row.classList.toggle("on", level === input.activity);
    row.querySelector("strong").textContent = whole.format(maintenance);
    row.querySelector("i").style.setProperty("--w", `${(maintenance / highest) * 100}%`);
  }
  $("levels-note").textContent = own ? "Your numbers at each activity level." : "The example person at each activity level.";
}

function describe({ age, height, weight, sex, units: system }) {
  // Round before splitting, or 5 ft 11.96 in would read as 5 ft 12 in.
  const inches = Math.round(height * 10) / 10;
  const size = system === "metric"
    ? `${shorten(height)} cm, ${shorten(weight)} kg`
    : `${Math.floor(inches / 12)} ft ${shorten(inches % 12)} in, ${shorten(weight)} lb`;
  return `Age ${age}, ${size}, ${sex}`;
}

function calculate() {
  error.hidden = true;
  try {
    const input = read();
    show(input, true);
    did("did:calculate", `unit:${input.units}`, `level:${input.activity}`);
    return true;
  } catch (cause) {
    if (!(cause instanceof CalculationInputError)) throw cause;
    show(example, false);
    error.textContent = cause.message;
    error.hidden = false;
    return false;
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

function summary() {
  const text = (id) => $(id).textContent;
  return [
    `TDEE estimate: ${text("maintenance-value")} kcal a day (${text("margin-value")} if it is 10% off)`,
    text("result-person"),
    `Resting energy: ${text("resting-value")}, activity multiplier ${text("factor-value")}`,
    `Reference ranges: protein ${text("protein-value")}, carbohydrate ${text("carbohydrate-value")}, fat ${text("fat-value")}`,
    "Mifflin-St Jeor equation. An estimate, not medical advice. https://tdeefit.com/",
  ].join("\n");
}

$("copy-result").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(summary());
    $("copy-status").textContent = "Copied";
    did("did:copy");
  } catch {
    $("copy-status").textContent = "Your browser didn’t allow copying. You can print it instead.";
  }
});
$("print-result").addEventListener("click", () => { did("did:print"); print(); });

form.addEventListener("submit", (event) => {
  event.preventDefault();
  followsForm = true;
  if (calculate() && matchMedia("(max-width: 860px)").matches) $("results").scrollIntoView();
});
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
}));

// A browser can restore the form after a reload.
units = form.elements.units.value;
setUnits(units);
show(example, false);
