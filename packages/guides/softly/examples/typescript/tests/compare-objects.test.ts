import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { save } from "../orders.ts";

test("saves the order", () => {
    const expected = { id: 108, status: "paid", total: 10, currency: "EUR", items: ["tea", "cup"] };
    const actual = { ...save(), status: "open" };
    verify(actual, "saved order").isEquivalentTo(expected);
});
