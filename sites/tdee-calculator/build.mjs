// Fills in the tables of tdee-chart.html, so that they always agree with the calculator.
// calculator.js is a copy of public/calculator.js in o0lp/tdee-calculator. Change it there first, where its own tests are.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ACTIVITY_LEVELS, calculateTdee } from './calculator.js';

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const columns = { sedentary: 'Mostly sitting', light: 'Light, 1–3 days', moderate: 'Regular, 3–5 days', active: 'Active, 6–7 days' };
const people = { female: { age: 35, height: 165 }, male: { age: 35, height: 178 } };

export function chart(sex) {
  const rows = Array.from({ length: 15 }, (_, index) => 50 + index * 5).map((weight) => {
    const cells = Object.keys(ACTIVITY_LEVELS).map((activity) =>
      `<td>${whole.format(calculateTdee({ ...people[sex], weight, sex, units: 'metric', activity }).maintenance)}</td>`);
    return `<tr><th scope="row">${weight} kg<br>${whole.format(weight / 0.45359237)} lb</th>${cells.join('')}</tr>`;
  });
  const heads = Object.keys(ACTIVITY_LEVELS).map((activity) => `<th scope="col">${columns[activity]}</th>`);
  return `<div class="scroll"><table data-testid="chart-${sex}"><thead><tr><th scope="col">Weight</th>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

export default async function ({ out }) {
  const file = join(out, 'tdee-chart.html');
  const html = await readFile(file, 'utf8');
  await writeFile(file, html.replace(/<!-- chart:(female|male) -->/g, (_, sex) => chart(sex)));
}
