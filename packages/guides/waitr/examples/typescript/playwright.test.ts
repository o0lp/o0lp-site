import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { site } from "./practice.ts";

// guide:playwright
import { chromium } from "playwright";
import { waitUntil } from "@o0lp/waitr";

test("shows the new message", async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    const page = await browser.newPage();
    await page.goto(`${site}practice/dynamic-loading`);
    await page.locator("html[data-ready]").waitFor(); // The buttons work now.

    // Each button shows a spinner for two seconds.
    await page.getByTestId("show-hidden").click();
    await page.getByTestId("add-new").click();

    // Playwright waits for one element by itself. This waits until every spinner on the page is gone.
    const spinners = page.locator(".spinner").filter({ visible: true });
    await waitUntil(async () => (await spinners.count()) === 0, {
        timeout: 10_000,
        description: "every spinner to disappear",
    });

    verify(await page.getByTestId("new-message").textContent()).containsText("just added");
    await browser.close();
});
// guide:end
