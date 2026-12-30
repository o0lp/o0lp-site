import { verify, verifyRejects, verifyThrows } from "@o0lp/softly";
import { test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";
import { Cart } from "./carts.ts";

// guide:check-exceptions
test("refuses a count of zero", () => {
    const cart = new Cart();

    const error = verifyThrows(() => cart.add("tea", 0), RangeError, { message: "adding no tea" });

    verify(error?.message, "the reason").containsText("at least 1");
    cart.add("tea", 1); // A valid call works. An error here ends the test.
});
// guide:end

// guide:check-async-exceptions
test("refuses to pay for nothing", async () => {
    const cart = new Cart();

    await verifyRejects(() => cart.pay(), Error, { contains: "empty", message: "paying for nothing" });
});
// guide:end

test("shows the report", () => checkFailingTest("check-exceptions"));
