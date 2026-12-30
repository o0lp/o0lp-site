import { defineConfig } from "vitest/config";

// The tests in the folder "tests" fail on purpose. output.ts runs them for their reports.
export default defineConfig({
    test: {
        include: [process.env.FAILING ? "tests/*.test.ts" : "*.test.ts"],
        setupFiles: ["@o0lp/softly/vitest"],
        testTimeout: 60_000,
        // A browser can take a while to start.
        hookTimeout: 60_000,
    },
});
