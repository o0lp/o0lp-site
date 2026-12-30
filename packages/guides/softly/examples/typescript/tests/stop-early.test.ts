import { verify } from "@o0lp/softly";
import { expect, test } from "vitest";
import { find } from "../orders.ts";

test("needs an order", () => {
    const order = find(7);
    expect(order, "order 7").toBeDefined();
    verify(order?.status).isEqualTo("paid");
});
