package guides;

// guide:use-sign-in
import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import org.junit.jupiter.api.Test;

class ProfileTest {
    record User(String username, String name) {}

    @Test
    void showsMyName() {
        var me = SignedIn.API.get("auth/me");

        verify(me).isOk();
        var user = me.json(User.class);
        verify(user.username()).isEqualTo("standard");
        verify(user.name()).isEqualTo("Sam Standard");
    }

    @Test
    void needsASignIn() {
        verify(new Client(Practice.API).get("auth/me")).isUnauthorized();
    }
}
// guide:end
