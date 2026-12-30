package guides;

import static com.o0lp.softly.Softly.verify;
import static com.o0lp.softly.Softly.verifyThrows;

import com.o0lp.fetchly.Client;
import com.o0lp.fetchly.RequestTimeoutException;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class TimeTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:limit-time
    @Test
    void givesUpOnASlowPage() {
        verifyThrows(
                RequestTimeoutException.class,
                () -> api.get("delay/3000", it -> it.timeout(Duration.ofMillis(300))));
    }
    // guide:end

    // guide:check-time
    @Test
    void answersWithinTwoSeconds() {
        var response = api.get("products/1");

        verify(response).isOk();
        verify(response.elapsed(), "time for a product").isLessThan(Duration.ofSeconds(2));
    }
    // guide:end
}
