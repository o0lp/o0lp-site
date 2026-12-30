import { softScope, verify } from "@o0lp/softly";
import { expect, test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";
import { find } from "./orders.ts";

// guide:fail-hard
test("needs an order", () => {
    const order = find(42);

    expect(order, "order 42").toBeDefined();

    verify(order?.status).isEqualTo("paid");
    verify(order?.total).isEqualTo(10);
});
// guide:end

// guide:soft-step
test("shops in two steps", () => {
    const order = find(42);

    softScope(() => {
        verify(order?.status).isEqualTo("paid");
        verify(order?.currency).isEqualTo("EUR");
    });

    // Runs only when nothing in the first step failed.
    verify(order?.items, "items to send").containsValue("tea");
});
// guide:end

test("shows the report", () => checkFailingTest("stop-early"));
