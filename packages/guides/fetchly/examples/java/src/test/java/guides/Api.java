package guides;

// guide:share-client
import com.o0lp.fetchly.Client;
import java.time.Duration;

final class Api {
    static final Client CLIENT = new Client(Practice.API, it -> it.header("Accept", "application/json")
            .header("X-Sandbox-Id", Practice.SANDBOX)
            .timeout(Duration.ofSeconds(20)));

    private Api() {}
}
// guide:end
