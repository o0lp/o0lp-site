import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { test } from "vitest";
import * as practice from "./practice.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

// guide:send-files
import { createHash } from "node:crypto";

interface Upload {
    files: { name: string; type: string; sha256: string }[];
}

test("receives the file as it was", async () => {
    const sent = "Tea, 2 boxes";

    const uploaded = await api.post("uploads", {
        form: { title: "Delivery note" },
        files: { file: new File([sent], "note.txt", { type: "text/plain" }) },
    });

    const file = uploaded.ensureSuccess().json<Upload>().files[0];
    verify(file?.name).isEqualTo("note.txt");
    verify(file?.type).isEqualTo("text/plain");
    const checksum = createHash("sha256").update(sent).digest("hex");
    verify(file?.sha256, "checksum of the content").isEqualTo(checksum);
});
// guide:end

// guide:download-file
test("downloads the notes", async () => {
    const downloaded = await api.get("downloads/notes.txt");

    verify(downloaded).isOk();
    verify(downloaded.headers.get("Content-Disposition")).containsText("notes.txt");
    const expected = new TextEncoder().encode("These notes came from a practice download.\n");
    verify([...downloaded.body], "content of the file").isEqualTo([...expected]);
});
// guide:end
