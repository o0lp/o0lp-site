import { verify } from "@o0lp/softly";
import { test } from "vitest";

test("sorts the products", () => {
    const products = ["cup", "tea", "tea"];
    verify(products, "products in order").isEqualTo(["cup", "spoon", "tea"]);
    verify(products, "products").hasNoDuplicates();
});
