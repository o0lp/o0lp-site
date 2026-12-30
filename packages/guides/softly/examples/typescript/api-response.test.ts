import { checkFailingTest } from "../../../shared/typescript/output.ts";

// guide:check-api-response
import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { api, sandbox } from "./practice.ts";

const headers = { "X-Sandbox-Id": sandbox };

test("returns the backpack", async () => {
    const response = await fetch(`${api}/products/1`, { headers });

    verify(response, "product status").isSuccessStatus();
    verify(response.headers.get("Content-Type"), "product format").startsWithText("application/json");
    verify(await response.text(), "product body").isJsonEquivalentTo(`
        {
          "id": 1,
          "version": 1,
          "createdAt": "2026-01-01T09:00:00.000Z",
          "updatedAt": "2026-01-01T09:00:00.000Z",
          "name": "Canvas Backpack",
          "category": "Bags",
          "price": 59.99,
          "stock": 25,
          "rating": 4.6,
          "description": "Water-resistant 20 litre backpack with a padded laptop sleeve."
        }`);
});
// guide:end

// guide:check-some-fields
interface Product {
    name: string;
    price: number;
    stock: number;
}

test("returns the fields that matter", async () => {
    const response = await fetch(`${api}/products/1`, { headers });
    const product = (await response.json()) as Product;

    verify(product.name).isEqualTo("Canvas Backpack");
    verify(product.price).isGreaterThan(0);
    verify(product.stock).isGreaterThan(0);
});
// guide:end

// guide:ignore-fields
test("creates a todo", async () => {
    const response = await fetch(`${api}/todos`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Buy tea" }),
    });

    verify(await response.json(), "the new todo").isEquivalentTo(
        { title: "Buy tea", status: "todo", priority: "medium", dueDate: null, version: 1 },
        { ignoreMembers: ["id", "createdAt", "updatedAt"] },
    );
});
// guide:end

test("shows the report", () => checkFailingTest("check-api-response"));
