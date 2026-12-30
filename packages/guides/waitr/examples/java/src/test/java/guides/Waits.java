package guides;

// guide:share-settings
import com.o0lp.waitr.Waiter;
import java.time.Duration;
import java.util.Optional;

final class Waits {
    // A slow computer can be given more time: WAIT_FACTOR=3 mvn test
    private static final int FACTOR =
            Integer.parseInt(Optional.ofNullable(System.getenv("WAIT_FACTOR")).orElse("1"));

    /** For what the page or program does itself. */
    static final Waiter SHORT = Waiter.upTo(Duration.ofSeconds(5L * FACTOR)).every(Duration.ofMillis(50));

    /** For work on a server, such as a report or an email. */
    static final Waiter LONG = Waiter.upTo(Duration.ofSeconds(60L * FACTOR)).every(Duration.ofMillis(500));

    private Waits() {}
}
// guide:end
