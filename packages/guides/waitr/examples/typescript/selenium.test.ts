import path from "node:path";
import { verify } from "@o0lp/softly";
import { afterEach, beforeEach, test } from "vitest";
import { site } from "./practice.ts";
import { Options, ServiceBuilder } from "selenium-webdriver/chrome.js";

let driver: WebDriver;

beforeEach(async () => {
    const options = new Options();
    options.addArguments("--headless=new", "--no-sandbox");
    if (process.env.CHROMIUM_PATH) options.setBinaryPath(process.env.CHROMIUM_PATH);
    const builder = new Builder().forBrowser("chrome").setChromeOptions(options);
    const folder = process.env.CHROMEWEBDRIVER;
    if (folder) builder.setChromeService(new ServiceBuilder(path.join(folder, "chromedriver")));
    driver = await builder.build();
});
afterEach(() => driver.quit());

// guide:selenium
import { Builder, By, error, type WebDriver } from "selenium-webdriver";
import { waitUntil } from "@o0lp/waitr";

const isLoading = (problem: unknown) =>
    problem instanceof error.NoSuchElementError || problem instanceof error.StaleElementReferenceError;

test("shows the new message", async () => {
    await driver.get(`${site}practice/dynamic-loading`);
    const wait = { timeout: 10_000, interval: 100, ignore: isLoading };

    // The page says when its buttons work. This one adds a message after two seconds.
    await waitUntil(() => driver.findElement(By.css("html[data-ready]")), wait);
    await driver.findElement(By.css("[data-testid='add-new']")).click();

    const message = await waitUntil(
        async () => {
            const element = await driver.findElement(By.css("[data-testid='new-message']"));
            return (await element.isDisplayed()) && element.getText();
        },
        { ...wait, description: "the new message to appear" },
    );

    verify(message).containsText("just added");
});
// guide:end

// guide:implicit-wait
test("turns the implicit wait off", async () => {
    await driver.manage().setTimeouts({ implicit: 5000 });

    const { implicit } = await driver.manage().getTimeouts();
    await driver.manage().setTimeouts({ implicit: 0 });
    try {
        await driver.get(`${site}practice/dynamic-loading`);
        await waitUntil(() => driver.findElement(By.css("html[data-ready]")), {
            timeout: 10_000,
            interval: 100,
            ignore: isLoading,
        });
    } finally {
        await driver.manage().setTimeouts({ implicit });
    }

    // The old setting is back.
    verify((await driver.manage().getTimeouts()).implicit).isEqualTo(5000);
});
// guide:end
