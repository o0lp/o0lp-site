import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";
import { save, type Order } from "./orders.ts";

// guide:compare-objects
test("saves the order", () => {
    const expected: Order = { id: 108, status: "paid", total: 10, currency: "EUR", items: ["tea", "cup"] };

    const actual = save();

    verify(actual, "saved order").isEquivalentTo(expected);
});
// guide:end

// guide:compare-ignoring
test("saves everything but the number", () => {
    const expected: Order = { id: 0, status: "paid", total: 10, currency: "EUR", items: ["tea", "cup"] };

    verify(save(), "saved order").isEquivalentTo(expected, { ignoreMembers: ["id"] });
});
// guide:end

// guide:compare-part
test("saves the parts", () => {
    const { status, total } = save();

    verify({ status, total }, "status and total").isEquivalentTo({ status: "paid", total: 10 });
});
// guide:end

// guide:compare-same
test("keeps one basket", () => {
    const basket: string[] = [];
    const again = basket;

    verify(again, "the same basket").isSameAs(basket);
});
// guide:end

test("shows the report", () => checkFailingTest("compare-objects"));
