// guide:share-client
// api.ts
import { Client } from "@o0lp/fetchly";
import { api as address, sandbox } from "./practice.ts";

export const api = new Client(address, {
    headers: { Accept: "application/json", "X-Sandbox-Id": sandbox },
    timeout: 20_000,
});

// products.test.ts
import { verify } from "@o0lp/softly";
import { test } from "vitest";

test("reads a product", async () => {
    const response = await api.get("products/1");
    verify(response.json<{ name: string }>().name).isEqualTo("Canvas Backpack");
});

test("lists products", async () => {
    verify(await api.get("products")).isOk();
});
// guide:end
