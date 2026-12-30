package guides;

import static com.o0lp.softly.Softly.verify;
import static guides.Orders.find;

import com.o0lp.softly.Softly;
import org.junit.jupiter.api.Test;

class StopEarlyTest {
    // guide:fail-hard
    @Test
    void needsAnOrder() {
        var order = find(42).orElseThrow(() -> new AssertionError("Order 42 is not there."));

        verify(order.status()).isEqualTo("paid");
        verify(order.total()).isEqualTo(10);
    }
    // guide:end

    // guide:soft-step
    @Test
    void shopsInTwoSteps() {
        var order = find(42).orElseThrow();

        Softly.softScope(() -> {
            verify(order.status()).isEqualTo("paid");
            verify(order.currency()).isEqualTo("EUR");
        });

        // Runs only when nothing in the first step failed.
        verify(order.items(), "items to send").containsValue("tea");
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("stop-early", shop.MissingOrderTest.class);
    }
}
