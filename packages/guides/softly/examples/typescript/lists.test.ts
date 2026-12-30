import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";
import type { Order } from "./orders.ts";

// guide:check-lists
test("sorts the products", () => {
    const products = ["cup", "spoon", "tea"];

    verify(products, "products").hasCount(3);
    verify(products, "products in order").isEqualTo(["cup", "spoon", "tea"]);
    verify(products, "products in any order").hasSameItemsAs(["tea", "cup", "spoon"]);
    verify(products, "the two that we need").containsAll(["tea", "cup"]);
    verify(products, "products").hasNoDuplicates();
    verify(products, "sorted by name").isInOrder();
});
// guide:end

// guide:check-every-item
test("checks every price", () => {
    const prices = [4.5, 12, 0.99];

    verify(prices, "prices").isNotEmpty();
    verify(prices, "every price is above zero").allSatisfy((price) => price > 0);
    verify(prices, "no price is above 100").noneSatisfy((price) => price > 100);
});
// guide:end

// guide:check-each-item
test("checks each order", () => {
    const orders: Order[] = [
        { id: 1, status: "paid", total: 10, currency: "EUR", items: ["tea"] },
        { id: 2, status: "paid", total: 5, currency: "EUR", items: ["cup"] },
    ];

    for (const order of orders) {
        verify(order.total, `total of order ${order.id}`).isGreaterThan(0);
        verify(order.items, `items of order ${order.id}`).isNotEmpty();
    }
});
// guide:end

// guide:check-dictionary
test("counts the stock", () => {
    const stock = new Map([
        ["tea", 12],
        ["cup", 3],
    ]);

    verify(stock, "stock").hasKey("tea");
    verify(stock, "cups in stock").hasEntry("cup", 3);
    verify(stock, "stock").doesNotHaveKey("spoon");
});
// guide:end

test("shows the report", () => checkFailingTest("check-lists"));
