package guides;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.platform.engine.discovery.DiscoverySelectors.selectClass;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.platform.engine.TestExecutionResult;
import org.junit.platform.launcher.LauncherDiscoveryRequest;
import org.junit.platform.launcher.TestExecutionListener;
import org.junit.platform.launcher.TestIdentifier;
import org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder;
import org.junit.platform.launcher.core.LauncherFactory;

/** Compares what a test prints with the text that the guide shows. UPDATE_OUTPUT=1 writes that text instead. */
public final class Output {
    private Output() {}

    /** The report of a test that fails on purpose. Those are in the package "shop". */
    public static void checkFailingTest(String name, Class<?> test) throws IOException {
        LauncherDiscoveryRequest request =
                LauncherDiscoveryRequestBuilder.request().selectors(selectClass(test)).build();
        var errors = new ArrayList<Throwable>();
        LauncherFactory.create().execute(request, new TestExecutionListener() {
            @Override
            public void executionFinished(TestIdentifier test, TestExecutionResult result) {
                result.getThrowable().ifPresent(errors::add);
            }
        });
        assertEquals(1, errors.size(), errors::toString);
        // An exception of the test keeps its own message, and the report comes with it.
        var error = errors.get(0);
        var text = new StringBuilder(error.toString());
        for (var other : error.getSuppressed()) text.append('\n').append(other);
        var report = Pattern.compile("(?s)BUG REPORT: copy everything below this line =+\\n(.*?)\\n=+ END OF BUG REPORT")
                .matcher(text);
        if (!report.find()) throw new AssertionError("No report in:\n" + text);
        check(name, report.group(1));
    }

    public static void check(String name, String text) throws IOException {
        var file = Path.of(System.getenv("OUTPUT_DIRECTORY"), name + ".txt");
        var steady = makeSteady(text);
        if ("1".equals(System.getenv("UPDATE_OUTPUT"))) {
            Files.writeString(file, steady + "\n");
            return;
        }
        assertEquals(
                Files.readString(file).replace("\r\n", "\n").stripTrailing(),
                steady,
                () -> file + " is out of date. Run: npm run examples -- --update");
    }

    /** Replaces what differs on each computer and in each run: folders, the sandbox, times and the number of attempts. */
    private static String makeSteady(String text) {
        text = text.strip()
                .replace(Practice.SITE, "https://testersplayground.com/")
                .replace(Practice.SANDBOX, "test-1f0c");
        String[][] rules = {
            // Of the headers in an answer, only those of the site itself. The network in front of it adds more, and
            // the guide says that they are left out.
            {
                "(?mi)^< (?!(?:date|cache-control|x-sandbox-id|content-type|content-length):)[\\w-]+: .*\\n", ""
            },
            {"(?mi)^(< date: ).+", "$1Wed, 30 Dec 2026 09:00:00 GMT"},
            {"\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d:\\d\\d UTC", "2026-12-30 09:00:00 UTC"},
            {"timed out after \\d+ ms", "timed out after 500 ms"},
            {"(< .*, after|returned .* in) \\d+ ms", "$1 12 ms"},
            {"\\d+ attempts", "3 attempts"},
            {"attempts: \\d+", "attempts: 3"},
            {"packages/guides/\\w+/examples/java/", ""},
        };
        for (var rule : rules) text = text.replaceAll(rule[0], rule[1]);
        return text.replaceAll(
                        "(?s)\\n## Environment\\n.*?(?=\\n## |$)",
                        Matcher.quoteReplacement("\n## Environment\n\n- **System:** Ubuntu 24.04.5 LTS, amd64\n"
                                + "- **Runtime:** Java 21.0.13\n- **Culture:** en-US, time zone UTC"))
                .stripTrailing();
    }
}
