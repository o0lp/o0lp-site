// guide:share-settings
// waits.ts
import { waitUntil } from "@o0lp/waitr";

// A slow computer can be given more time: WAIT_FACTOR=3 npx vitest run
const factor = Number(process.env.WAIT_FACTOR ?? 1);

/** For what the page or program does itself. */
export const waitShort = <T>(condition: () => T | Promise<T>, description: string) =>
    waitUntil(condition, { timeout: 5000 * factor, interval: 50, description });

/** For work on a server, such as a report or an email. */
export const waitLong = <T>(condition: () => T | Promise<T>, description: string) =>
    waitUntil(condition, { timeout: 60_000 * factor, interval: 500, description });
// guide:end

import { test } from "vitest";

// guide:use-settings
test("opens the menu", async () => {
    const opensAt = Date.now() + 100;

    await waitShort(() => Date.now() > opensAt, "the menu to open");
});
// guide:end
