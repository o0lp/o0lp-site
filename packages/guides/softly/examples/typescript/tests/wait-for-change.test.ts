import { verify } from "@o0lp/softly";
import { tryWaitUntil } from "@o0lp/waitr";
import { test } from "vitest";

test("finishes the report", async () => {
    const isFinished = await tryWaitUntil(() => false, { timeout: 200, interval: 100 });
    verify(isFinished, "the report is finished").isTrue();
});
