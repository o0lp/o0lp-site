import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { softScope, SoftlyError, verify } from "@o0lp/softly";
import { test } from "vitest";

// guide:keep-evidence
// setup.ts, which is in setupFiles of vitest.config.ts, after "@o0lp/softly/vitest"
import { mkdirSync, writeFileSync } from "node:fs";
import { configure } from "@o0lp/softly";

/** What the test saw last. Set it before you check it. */
export const page = { body: "", saved: [] as string[] };

configure({
    onFailure() {
        const file = `test-results/body-${Date.now()}-${page.saved.length}.txt`;
        mkdirSync("test-results", { recursive: true });
        writeFileSync(file, page.body);
        page.saved.push(file);
        console.log(`The page is saved in ${file}`);
    },
});
// guide:end

// guide:use-evidence
test("shows the total", () => {
    page.body = "<h1>Order 42</h1><p>Total: 10 EUR</p>";

    verify(page.body, "order page").containsText("Total: 10 EUR");
});
// guide:end

test("saves the body of a failure", () => {
    page.body = "nothing";
    assert.throws(() => softScope(() => void verify(page.body).containsText("Total")), SoftlyError);
    assert.deepEqual(page.saved.map((file) => readFileSync(file, "utf8")), ["nothing"]);
});
