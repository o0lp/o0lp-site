package guides;

// guide:sign-in
import com.o0lp.fetchly.Client;
import java.util.Map;

final class SignedIn {
    /** A client that is signed in as the test user. The first test that needs it signs in, and only once. */
    static final Client API = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX)
            .header("Authorization", "Bearer " + signIn()));

    record Login(String accessToken) {}

    private SignedIn() {}

    private static String signIn() {
        var user = Map.of("username", "standard", "password", System.getenv("PRACTICE_PASSWORD"));
        var login = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX))
                .post("auth/login", it -> it.json(user));
        return login.ensureSuccess().json(Login.class).accessToken();
    }
}
// guide:end
