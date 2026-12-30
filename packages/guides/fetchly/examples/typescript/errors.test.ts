import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { test } from "vitest";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:check-errors
interface Problem {
    title: string;
    errors: { field: string; message: string }[];
}

test("refuses a todo without a title", async () => {
    const response = await api.post("todos", { json: { title: "" } });

    verify(response).hasStatus(422);
    const problem = response.json<Problem>();
    verify(problem.title).isEqualTo("Validation failed");
    verify(problem.errors, "fields that are wrong").isEquivalentTo([{ field: "title", message: "Required." }]);
});
// guide:end

// guide:check-many-errors
test.each([
    { body: '{ "title": "" }', status: 422 },
    { body: '{ "title": "Buy tea", "priority": "huge" }', status: 422 },
    { body: "{}", status: 422 },
    { body: '{ "title": ', status: 400 },
])("answers $status to $body", async ({ body, status }) => {
    const response = await api.post("todos", { body });

    verify(response, `status for ${body}`).hasStatus(status);
});
// guide:end
