import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";
import { verifyPaid } from "./checks.ts";

// guide:use-own-check
test("pays the order", () => {
    const order = { id: 42, status: "paid", total: 10, currency: "EUR", items: ["tea"] };

    verifyPaid(order);
    verify(order.currency).isEqualTo("EUR");
});
// guide:end

test("shows the report", () => checkFailingTest("own-checks"));
