// Compares what a test prints with the text that the guide shows. UPDATE_OUTPUT=1 writes that text instead.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as practice from "./practice.ts";

const BUILD = /^(GITHUB_|TF_BUILD|BUILD_|SOFTLY_|VITEST)/;
let printed: Promise<string> | undefined;

/** Runs the tests that fail on purpose in a Vitest of their own, so that the reports are what a reader gets. */
function runFailingTests(): Promise<string> {
    // A computer that builds adds its branch and commit to a report. A reader has others.
    const variables = Object.fromEntries(Object.entries(process.env).filter(([name]) => !BUILD.test(name)));
    const vitest = path.resolve(import.meta.dirname, "../../node_modules/vitest/vitest.mjs");
    return new Promise((done) => {
        const env = { ...variables, NO_COLOR: "1", FAILING: "1" };
        execFile(process.execPath, [vitest, "run"], { env, timeout: 60_000 }, (_, out, error) => done(out + error));
    });
}

/** The report of the test in tests/<name>.test.ts. */
export async function checkFailingTest(name: string): Promise<void> {
    const text = await (printed ??= runFailingTests());
    const all = text.matchAll(/BUG REPORT: copy everything below this line =+\n(.*?)\n=+ END OF BUG REPORT/gs);
    const reports = new Set([...all].map(([, report = ""]) => report).filter((report) => report.includes(`tests/${name}.test.ts`)));
    assert.equal(reports.size, 1, `No single report for ${name} in:\n${text}`);
    check(name, [...reports].join());
}

export function check(name: string, text: string): void {
    const file = path.join(process.env.OUTPUT_DIRECTORY ?? "", `${name}.txt`);
    const steady = makeSteady(text);
    if (process.env.UPDATE_OUTPUT === "1") return writeFileSync(file, `${steady}\n`);
    assert.equal(steady, readFileSync(file, "utf8").trimEnd(), `${file} is out of date. Run: npm run examples -- --update`);
}

/** Replaces what differs on each computer and in each run: folders, the sandbox, times and the number of attempts. */
function makeSteady(text: string): string {
    const rules: [RegExp, string][] = [
        // Of the headers in an answer, only those of the site itself. The network in front of it adds more, and the guide says that they are left out.
        [/^< (?!(?:date|cache-control|x-sandbox-id|content-type|content-length):)[\w-]+: .*\n/gim, ""],
        [/^(< date: ).+/gim, "$1Wed, 30 Dec 2026 09:00:00 GMT"],
        [/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d UTC/g, "2026-12-30 09:00:00 UTC"],
        [/timed out after \d+ ms/g, "timed out after 500 ms"],
        [/(< .*, after|returned .* in) \d+ ms/g, "$1 12 ms"],
        [/\d+ attempts/g, "3 attempts"],
        [/attempts: \d+/g, "attempts: 3"],
        [
            /\n## Environment\n[^]*?(?=\n## |$)/,
            "\n## Environment\n\n- **System:** Ubuntu 24.04.5 LTS, x86_64\n- **Runtime:** Node.js 22.24.0\n- **Culture:** en-US, time zone UTC",
        ],
        [/packages\/guides\/\w+\/examples\/typescript\//g, ""],
    ];
    const own = text.trim().replaceAll(practice.site, "https://testersplayground.com/").replaceAll(practice.sandbox, "test-1f0c");
    return rules.reduce((steady, [pattern, replacement]) => steady.replace(pattern, replacement), own).trimEnd();
}
