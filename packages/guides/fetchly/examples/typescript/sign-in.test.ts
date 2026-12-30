process.env.PRACTICE_PASSWORD = "Practice123!";

// guide:sign-in
// signed-in.ts
import { Client } from "@o0lp/fetchly";
import * as practice from "./practice.ts";

const sandbox = { "X-Sandbox-Id": practice.sandbox };
let token: Promise<string> | undefined;

async function signIn(): Promise<string> {
    const user = { username: "standard", password: process.env.PRACTICE_PASSWORD };
    const login = await new Client(practice.api, { headers: sandbox }).post("auth/login", { json: user });
    return login.ensureSuccess().json<{ accessToken: string }>().accessToken;
}

/** A client that is signed in as the test user. */
export async function signedIn(): Promise<Client> {
    // The first test signs in. All others in this file wait for the same token.
    token ??= signIn();
    return new Client(practice.api, { headers: { ...sandbox, Authorization: `Bearer ${await token}` } });
}
// guide:end

// guide:use-sign-in
import { get } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { test } from "vitest";

test("shows my name", async () => {
    const me = await (await signedIn()).get("auth/me");

    verify(me).isOk();
    const user = me.json<{ username: string; name: string }>();
    verify(user.username).isEqualTo("standard");
    verify(user.name).isEqualTo("Sam Standard");
});

test("needs a sign-in", async () => {
    verify(await get(`${practice.api}/auth/me`)).isUnauthorized();
});
// guide:end
