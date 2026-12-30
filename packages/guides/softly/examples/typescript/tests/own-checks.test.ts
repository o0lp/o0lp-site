import { test } from "vitest";
import { verifyPaid } from "../checks.ts";

test("pays the order", () => {
    const order = { id: 42, status: "open", total: 0, currency: "EUR", items: ["tea"] };
    verifyPaid(order);
});
