import { checkFailingTest } from "../../../shared/typescript/output.ts";

// guide:wait-for-change
import { verify } from "@o0lp/softly";
import { tryWaitUntil } from "@o0lp/waitr";
import { test } from "vitest";
import { api, sandbox } from "./practice.ts";

const headers = { "X-Sandbox-Id": sandbox, "Content-Type": "application/json" };

async function read(address: string, options = {}): Promise<{ id: string; status: string }> {
    const response = await fetch(`${api}/${address}`, { headers, ...options });
    return response.json();
}

test("finishes the report", async () => {
    const job = await read("jobs", { method: "POST", body: JSON.stringify({ durationMs: 1000 }) });

    const isFinished = await tryWaitUntil(
        async () => (await read(`jobs/${job.id}`)).status === "succeeded",
        { timeout: 10_000, interval: 200 },
    );
    verify(isFinished, "the report is finished").isTrue();
});
// guide:end

test("shows the report", () => checkFailingTest("wait-for-change"));
