package guides;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.o0lp.fetchly.Client;
import com.o0lp.fetchly.RequestException;
import com.o0lp.fetchly.StatusException;
import com.o0lp.waitr.WaitTimeoutException;
import com.o0lp.waitr.Waiter;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class IgnoreErrorsTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:ignore-errors
    @Test
    void waitsForTheServiceToStart() {
        Waiter.upTo(Duration.ofSeconds(30))
                .every(Duration.ofMillis(200))
                .describedAs("the payment service to start")
                .ignoring(StatusException.class)
                .ignoring(RequestException.class)
                .untilFound(() -> api.get("flaky/payment", it -> it.query("failures", 2)).ensureSuccess());
    }
    // guide:end

    @Test
    void keepsTheLastError() {
        var waiting = Waiter.upTo(Duration.ofMillis(300)).ignoring(IllegalStateException.class);
        var error = assertThrows(WaitTimeoutException.class, () -> waiting.until(() -> {
            throw new IllegalStateException("refused");
        }));
        assertEquals("refused", error.getCause().getMessage());
    }
}
