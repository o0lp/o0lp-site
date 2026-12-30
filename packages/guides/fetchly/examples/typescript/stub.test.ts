// guide:stub-handler
// stub-server.ts
import type { Reply, Request } from "@o0lp/fetchly";

/** Answers every request itself, so that a test needs no network. */
export class StubServer {
    readonly asked: string[] = [];

    constructor(private readonly reply: Reply) {}

    transport = (request: Request): Reply => {
        this.asked.push(request.url);
        return this.reply;
    };
}
// guide:end

// guide:use-stub
import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { test } from "vitest";

test("asks for the right product", async () => {
    const teapot = { id: 42, name: "Teapot", price: 24.5 };
    const server = new StubServer({ status: 200, body: JSON.stringify(teapot) });
    const shop = new Client("https://shop.example", { transport: server.transport });

    const response = await shop.get("products/{id}", { path: { id: 42 } });

    verify(server.asked, "addresses that were asked").isEqualTo(["https://shop.example/products/42"]);
    verify(response.json<typeof teapot>().name).isEqualTo("Teapot");
});
// guide:end
