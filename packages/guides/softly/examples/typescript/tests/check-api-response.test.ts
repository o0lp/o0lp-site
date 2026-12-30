import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { api, sandbox } from "../practice.ts";

const headers = { "X-Sandbox-Id": sandbox };

test("returns the product", async () => {
    const response = await fetch(`${api}/products/999`, { headers });

    verify(response, "product status").isSuccessStatus();
    verify(response.headers.get("Content-Type"), "product format").startsWithText("application/json");
    verify(response.headers.has("Cache-Control"), "product caching").isTrue();
});
