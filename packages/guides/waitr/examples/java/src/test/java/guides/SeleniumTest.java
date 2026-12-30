package guides;

import static com.o0lp.softly.Softly.verify;

import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

class SeleniumTest {
    private WebDriver driver;

    @BeforeEach
    void openBrowser() {
        var options = new ChromeOptions().addArguments("--headless=new", "--no-sandbox");
        Optional.ofNullable(System.getenv("CHROMIUM_PATH")).ifPresent(options::setBinary);
        Optional.ofNullable(System.getenv("CHROMEWEBDRIVER"))
                .ifPresent(folder -> System.setProperty("webdriver.chrome.driver", folder + "/chromedriver"));
        driver = new ChromeDriver(options);
    }

    @AfterEach
    void closeBrowser() {
        driver.quit();
    }

    // guide:selenium
    @Test
    void showsTheNewMessage() {
        driver.get(Practice.SITE + "practice/dynamic-loading");
        var wait = new WebDriverWait(driver, Duration.ofSeconds(10));

        // The page says when its buttons work. This one adds a message after two seconds.
        wait.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("html[data-ready]")));
        driver.findElement(By.cssSelector("[data-testid='add-new']")).click();

        var message = wait.until(
                ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[data-testid='new-message']")));

        verify(message.getText()).containsText("just added");
    }
    // guide:end

    // guide:implicit-wait
    @Test
    void turnsTheImplicitWaitOff() {
        var timeouts = driver.manage().timeouts();
        timeouts.implicitlyWait(Duration.ofSeconds(5));

        var before = timeouts.getImplicitWaitTimeout();
        timeouts.implicitlyWait(Duration.ZERO);
        try {
            driver.get(Practice.SITE + "practice/dynamic-loading");
            new WebDriverWait(driver, Duration.ofSeconds(10))
                    .until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("html[data-ready]")));
        } finally {
            timeouts.implicitlyWait(before);
        }

        // The old setting is back.
        verify(timeouts.getImplicitWaitTimeout()).isEqualTo(Duration.ofSeconds(5));
    }
    // guide:end
}
