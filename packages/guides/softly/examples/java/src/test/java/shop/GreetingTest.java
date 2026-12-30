package shop;

import static com.o0lp.softly.Softly.verify;

import guides.CustomerTest;
import org.junit.jupiter.api.Test;

public class GreetingTest extends CustomerTest {
    @Test
    void greetsTheCustomer() {
        var page = "Welcome back, C-123456";
        var login = "{ \"user\": \"ann\", \"password\": \"hunter2\" }";
        verify(page, "greeting").startsWithText("Hello");
        verify(login, "login that was sent").containsText("\"user\": \"bob\"");
    }
}
