import { WaitTimeoutError, waitUntil } from "@o0lp/waitr";
import { expect, test } from "vitest";
import { check } from "../../../shared/typescript/output.ts";

// guide:clear-message
async function waitForStock(readStock: () => number): Promise<void> {
    try {
        await waitUntil(readStock, {
            timeout: 500,
            until: (count) => count >= 5,
            description: "at least 5 cups in stock",
        });
    } catch (error) {
        if (error instanceof WaitTimeoutError) throw new Error(error.report.toBugReport(), { cause: error });
        throw error;
    }
}
// guide:end

test("waits for stock", () => waitForStock(() => 6));

test("shows the report", async () => {
    const messageOf = (waiting: Promise<unknown>) => waiting.then(() => expect.unreachable(), (error) => error.message);
    const waiting = waitUntil(() => false, { timeout: 500, description: "at least 5 cups in stock" });
    check("clear-message", await messageOf(waiting));
    check("last-value", await messageOf(waitForStock(() => 3)));
});
