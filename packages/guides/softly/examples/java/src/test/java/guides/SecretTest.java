package guides;

import static com.o0lp.softly.Softly.verify;

import org.junit.jupiter.api.Test;

class SecretTest extends CustomerTest {
    // guide:use-hidden-secrets
    @Test
    void greetsTheCustomer() {
        var page = "Welcome back, C-123456";

        verify(page, "greeting").startsWithText("Welcome");
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("hide-secrets", shop.GreetingTest.class);
    }
}
