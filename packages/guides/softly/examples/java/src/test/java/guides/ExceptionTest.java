package guides;

import static com.o0lp.softly.Softly.verify;
import static com.o0lp.softly.Softly.verifyThrows;

import java.util.concurrent.CompletionException;
import org.junit.jupiter.api.Test;

class ExceptionTest {
    // guide:check-exceptions
    @Test
    void refusesACountOfZero() {
        var cart = new Cart();

        var error = verifyThrows(IllegalArgumentException.class, () -> cart.add("tea", 0));

        verify(error.map(Throwable::getMessage).orElse(""), "the reason").containsText("at least 1");
        cart.add("tea", 1); // A valid call works. An error here ends the test.
    }
    // guide:end

    // guide:check-async-exceptions
    @Test
    void refusesToPayForNothing() {
        var cart = new Cart();

        // join throws a CompletionException, which has the message of the real error in it.
        verifyThrows(CompletionException.class, "empty", () -> cart.pay().join());
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("check-exceptions", shop.CartTest.class);
    }
}
