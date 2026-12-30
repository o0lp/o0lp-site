import { verify } from "@o0lp/softly";
import { test } from "vitest";
import { checkFailingTest } from "../../../shared/typescript/output.ts";

// guide:hide-secrets
// setup.ts, which is in setupFiles of vitest.config.ts, after "@o0lp/softly/vitest"
import { configure } from "@o0lp/softly";

// Customer numbers look like C-123456. They are personal, so no report may show one.
configure({ redact: (text) => text.replace(/C-\d{6}/g, "C-***") });
// guide:end

// guide:use-hidden-secrets
test("greets the customer", () => {
    const page = "Welcome back, C-123456";

    verify(page, "greeting").startsWithText("Welcome");
});
// guide:end

test("shows the report", () => checkFailingTest("hide-secrets"));
