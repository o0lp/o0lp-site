import { Client, RequestError, StatusError } from "@o0lp/fetchly";
import { waitUntil } from "@o0lp/waitr";
import { expect, test } from "vitest";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:ignore-errors
test("waits for the service to start", async () => {
    await waitUntil(
        async (signal) => {
            const response = await api.get("flaky/payment", { query: { failures: 2 }, signal });
            return response.ensureSuccess();
        },
        {
            timeout: 30_000,
            interval: 200,
            description: "the payment service to start",
            ignore: (error) => error instanceof StatusError || error instanceof RequestError,
        },
    );
});
// guide:end

test("keeps the last error", async () => {
    const waiting = waitUntil(() => Promise.reject(new TypeError("refused")), {
        timeout: 300,
        interval: 100,
        ignore: (error) => error instanceof TypeError,
    });
    await expect(waiting).rejects.toHaveProperty("cause.message", "refused");
});
