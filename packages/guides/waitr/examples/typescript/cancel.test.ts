import { waitUntil } from "@o0lp/waitr";
import { expect, test } from "vitest";

// guide:cancel
test("stops with the test", { timeout: 20_000 }, async ({ signal }) => {
    const started = Date.now();

    await waitUntil(() => Date.now() - started > 300, { timeout: 60_000, interval: 100, signal });
});
// guide:end

test("a cancel is not a timeout", async () => {
    const waiting = waitUntil(() => false, { timeout: 60_000, interval: 20, signal: AbortSignal.abort() });
    await expect(waiting).rejects.toHaveProperty("name", "AbortError");
});
