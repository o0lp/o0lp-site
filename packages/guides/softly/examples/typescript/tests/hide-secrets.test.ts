import { configure, verify } from "@o0lp/softly";
import { test } from "vitest";

configure({ redact: (text) => text.replace(/C-\d{6}/g, "C-***") });

test("greets the customer", () => {
    const page = "Welcome back, C-123456";
    const login = '{ "user": "ann", "password": "hunter2" }';
    verify(page, "greeting").startsWithText("Hello");
    verify(login, "login that was sent").containsText('"user": "bob"');
});
