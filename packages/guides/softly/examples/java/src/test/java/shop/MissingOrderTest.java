package shop;

import static com.o0lp.softly.Softly.verify;

import guides.Orders;
import org.junit.jupiter.api.Test;

public class MissingOrderTest {
    @Test
    void needsAnOrder() {
        var order = Orders.find(7).orElseThrow(() -> new AssertionError("Order 7 is not there."));
        verify(order.status()).isEqualTo("paid");
    }
}
