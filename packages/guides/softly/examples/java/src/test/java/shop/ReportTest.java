package shop;

import static com.o0lp.softly.Softly.verify;

import com.o0lp.waitr.Waiter;
import java.time.Duration;
import org.junit.jupiter.api.Test;

public class ReportTest {
    @Test
    void finishesTheReport() {
        var isFinished = Waiter.upTo(Duration.ofMillis(200)).every(Duration.ofMillis(100)).tryUntil(() -> false);
        verify(isFinished, "the report is finished").isTrue();
    }
}
