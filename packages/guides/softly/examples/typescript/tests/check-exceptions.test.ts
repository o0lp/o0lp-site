import { verifyThrows } from "@o0lp/softly";
import { test } from "vitest";
import { Cart } from "../carts.ts";

test("refuses a count of zero", () => {
    const cart = new Cart();
    verifyThrows(() => cart.add("tea", 1), RangeError, { message: "adding no tea" });
});
