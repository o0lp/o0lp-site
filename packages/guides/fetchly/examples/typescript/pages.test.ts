import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { expect, test } from "vitest";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:read-pages
interface EmployeePage {
    items: { id: number }[];
    pages: number;
}

test("lists every employee once", async () => {
    const ids: number[] = [];
    let pages = 1;
    for (let page = 1; page <= pages; page++) {
        expect(page, "The list never ends.").toBeLessThan(50);
        const response = await api.get("employees", { query: { limit: 40, page } });
        const result = response.ensureSuccess().json<EmployeePage>();
        ids.push(...result.items.map((employee) => employee.id));
        pages = result.pages;
    }

    verify(ids, "employees").hasCount(100);
    verify(ids, "employee numbers").hasNoDuplicates();
    verify(ids, "employee numbers").isInOrder();
});
// guide:end
