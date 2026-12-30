package guides;

import static org.junit.jupiter.api.Assertions.assertThrows;

import com.o0lp.waitr.WaitTimeoutException;
import com.o0lp.waitr.Waiter;
import java.time.Duration;
import java.util.function.IntSupplier;
import org.junit.jupiter.api.Test;

class MessageTest {
    // guide:clear-message
    static void waitForStock(IntSupplier readStock) {
        try {
            Waiter.upTo(Duration.ofMillis(500))
                    .describedAs("at least 5 cups in stock")
                    .until(readStock::getAsInt, count -> count >= 5);
        } catch (WaitTimeoutException error) {
            throw new AssertionError(error.report().toBugReport(), error);
        }
    }
    // guide:end

    @Test
    void waitsForStock() {
        waitForStock(() -> 6);
    }

    @Test
    void showsTheReport() throws Exception {
        var waiting = Waiter.upTo(Duration.ofMillis(500)).describedAs("at least 5 cups in stock");
        var error = assertThrows(WaitTimeoutException.class, () -> waiting.until(() -> false));
        Output.check("clear-message", error.getMessage());
        var report = assertThrows(AssertionError.class, () -> waitForStock(() -> 3));
        Output.check("last-value", report.getMessage());
    }
}
