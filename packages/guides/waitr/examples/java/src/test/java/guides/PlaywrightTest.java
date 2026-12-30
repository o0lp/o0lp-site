package guides;

import static com.o0lp.softly.Softly.verify;

import com.microsoft.playwright.BrowserType.LaunchOptions;
import com.microsoft.playwright.Locator.FilterOptions;
import com.microsoft.playwright.Playwright;
import com.o0lp.waitr.Waiter;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class PlaywrightTest {
    private static LaunchOptions options() {
        var options = new LaunchOptions();
        Optional.ofNullable(System.getenv("CHROMIUM_PATH")).map(Path::of).ifPresent(options::setExecutablePath);
        return options;
    }

    // guide:playwright
    @Test
    void showsTheNewMessage() {
        try (var playwright = Playwright.create()) {
            var page = playwright.chromium().launch(options()).newPage();
            page.navigate(Practice.SITE + "practice/dynamic-loading");
            page.locator("html[data-ready]").waitFor(); // The buttons work now.

            // Each button shows a spinner for two seconds.
            page.getByTestId("show-hidden").click();
            page.getByTestId("add-new").click();

            // Playwright waits for one element by itself. This waits until every spinner on the page is gone.
            var spinners = page.locator(".spinner").filter(new FilterOptions().setVisible(true));
            Waiter.upTo(Duration.ofSeconds(10))
                    .describedAs("every spinner to disappear")
                    .until(() -> spinners.count() == 0);

            verify(page.getByTestId("new-message").textContent()).containsText("just added");
        }
    }
    // guide:end
}
