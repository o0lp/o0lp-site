import { Client, StatusError } from "@o0lp/fetchly";
import { addReportSection, verify } from "@o0lp/softly";
import { expect, test } from "vitest";
import { check } from "../../../shared/typescript/output.ts";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:report-failure
test("shows the exchange of a failure", async () => {
    const response = await api.get("products/1", { headers: { Authorization: "Bearer my-secret-token" } });
    addReportSection("Request and response", () => response.toBugReport("200 OK"));

    verify(response).isOk();
    verify(response.text).containsText("Canvas Backpack");
});
// guide:end

test("shows the report", async () => {
    const response = await api.get("products/999", { headers: { Authorization: "Bearer my-secret-token" } });
    check("report-failure", response.toBugReport("200 OK"));
    try {
        response.ensureSuccess();
        expect.unreachable();
    } catch (error) {
        expect(error).toBeInstanceOf(StatusError);
        check("ensure-success", (error as Error).message);
    }
});
