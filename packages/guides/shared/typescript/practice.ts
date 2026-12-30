// guide:practice
// practice.ts: Testers Playground, a free site and API that is made for trying out tests.
import { randomUUID } from "node:crypto";

// The address of the site. Set PRACTICE_URL to test another copy of it.
export const site = process.env.PRACTICE_URL ?? "https://testersplayground.com/";
export const api = `${site}api`;

// Goes into the header X-Sandbox-Id. This run then has data of its own, which nobody else can change.
export const sandbox = `test-${randomUUID().replaceAll("-", "")}`;
// guide:end
