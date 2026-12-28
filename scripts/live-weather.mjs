// Opens the weather site as a visitor and fails when the forecast doesn't come. A workflow runs it every hour.
// It needs three failures in a row, because a weather service now and then fails for a minute.
import { chromium } from '@playwright/test';

const SITE = process.env.WEATHER_URL ?? 'https://many-skies.o0lp.com';
const PAUSE = Number(process.env.PAUSE ?? 90) * 1000;
const PLACES = [['Pittsburgh, PA', 40.44, -79.99], ['Denver, CO', 39.74, -104.99], ['Buffalo, NY', 42.89, -78.88]];

async function check(browser, [name, lat, lon]) {
  const start = Date.now();
  const response = await fetch(`${SITE}/api/forecast?lat=${lat}&lon=${lon}`, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`the forecast answered ${response.status}`);
  const forecast = await response.json();
  if (!(forecast.hours?.length > 24)) throw new Error('the forecast has no hours');
  const answered = (Date.now() - start) / 1000;
  if (answered > 10) throw new Error(`the forecast took ${answered.toFixed(1)} seconds`);

  const page = await browser.newPage();
  try {
    await page.addInitScript((place) => localStorage.setItem('many-skies', JSON.stringify({ place })), { name, lat, lon, tz: null });
    await page.goto(SITE);
    await page.getByTestId('temperature').waitFor({ timeout: 12_000 }).catch(async () => {
      throw new Error(`after 12 seconds the page says: ${await page.locator('#now').innerText()}`);
    });
  } finally {
    await page.close();
  }
  console.log(`${name}: the forecast answered in ${answered.toFixed(1)} seconds, and the page shows it.`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let failed = 0;
for (const place of PLACES) {
  if (failed) await new Promise((done) => setTimeout(done, PAUSE));
  try {
    await check(browser, place);
    failed = 0;
    break;
  } catch (error) {
    failed++;
    console.error(`${place[0]}: ${error.message}`);
  }
}
await browser.close();
process.exitCode = failed ? 1 : 0;
