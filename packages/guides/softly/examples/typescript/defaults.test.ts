import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "vitest";

// guide:share-defaults
// setup.ts, which is in setupFiles of vitest.config.ts, after "@o0lp/softly/vitest"
import { configure, step } from "@o0lp/softly";
import { beforeEach } from "vitest";

configure({ maxDetailLength: 2000 });

beforeEach(() => step("Open the shop"));
// guide:end

test("a check outside of a test throws", () => {
    const code = 'import { verify } from "@o0lp/softly"; verify(1).isEqualTo(2)';
    assert.throws(
        () => execFileSync(process.execPath, ["--input-type=module", "-e", code], { stdio: "pipe" }),
        /SoftlyError/,
    );
});
