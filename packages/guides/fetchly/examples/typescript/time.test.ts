import { Client, RequestTimeoutError } from "@o0lp/fetchly";
import { verify, verifyRejects } from "@o0lp/softly";
import { test } from "vitest";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:limit-time
test("gives up on a slow page", async () => {
    await verifyRejects(() => api.get("delay/3000", { timeout: 300 }), RequestTimeoutError, {
        message: "a page that takes too long",
    });
});
// guide:end

// guide:check-time
test("answers within two seconds", async () => {
    const response = await api.get("products/1");

    verify(response).isOk();
    verify(response.elapsed, "milliseconds for a product").isLessThan(2000);
});
// guide:end
