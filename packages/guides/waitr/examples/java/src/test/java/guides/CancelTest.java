package guides;

import static org.junit.jupiter.api.Assertions.assertThrows;

import com.o0lp.waitr.WaitInterruptedException;
import com.o0lp.waitr.Waiter;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

class CancelTest {
    // guide:cancel
    @Test
    @Timeout(20) // JUnit interrupts the test after 20 seconds, and the wait stops with it.
    void stopsWithTheTest() {
        var opensAt = System.nanoTime() + 300_000_000;

        Waiter.upTo(Duration.ofMinutes(1)).every(Duration.ofMillis(100)).until(() -> System.nanoTime() > opensAt);
    }
    // guide:end

    @Test
    void anInterruptIsNotATimeout() {
        Thread.currentThread().interrupt();
        assertThrows(
                WaitInterruptedException.class,
                () -> Waiter.upTo(Duration.ofMinutes(1)).until(() -> false));
        Thread.interrupted();
    }
}
