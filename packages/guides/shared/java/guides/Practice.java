package guides;

import java.util.Optional;
import java.util.UUID;

// guide:practice
/** Testers Playground, a free site and API that is made for trying out tests. */
public final class Practice {
    /** The address of the site. Set PRACTICE_URL to test another copy of it. */
    public static final String SITE =
            Optional.ofNullable(System.getenv("PRACTICE_URL")).orElse("https://testersplayground.com/");

    public static final String API = SITE + "api";

    /** Goes into the header X-Sandbox-Id. This run then has data of its own, which nobody else can change. */
    public static final String SANDBOX = "test-" + UUID.randomUUID().toString().replace("-", "");

    private Practice() {}
}
// guide:end
