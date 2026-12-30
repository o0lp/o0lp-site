import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { waitUntil } from "@o0lp/waitr";
import { test } from "vitest";
import * as practice from "./practice.ts";

// guide:background-job
class Export {
    isDone = false;

    start(): void {
        setTimeout(() => (this.isDone = true), 200);
    }
}
// guide:end

// guide:replace-sleep
test("finishes the export", async () => {
    const job = new Export();
    job.start();

    await waitUntil(() => job.isDone, { timeout: 10_000, interval: 50 });
});
// guide:end

// guide:wait-for-api
interface Job {
    id: string;
    status: string;
    result?: string;
}

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

test("finishes the report", async () => {
    const started = await api.post("jobs", { json: { durationMs: 1000 } });
    const { id } = started.ensureSuccess().json<Job>();

    const job = await waitUntil(
        async (signal) => {
            const response = await api.get("jobs/{id}", { path: { id }, signal });
            return response.ensureSuccess().json<Job>();
        },
        {
            timeout: 10_000,
            until: (job) => job.status === "succeeded",
            description: `report ${id} to finish`,
        },
    );

    verify(job.result).isEqualTo("Report ready");
});
// guide:end
