package shop;

import static guides.OrderChecks.verifyPaid;

import guides.Order;
import java.util.List;
import org.junit.jupiter.api.Test;

public class PaymentTest {
    @Test
    void paysTheOrder() {
        var order = new Order(42, "open", 0, "EUR", List.of("tea"));
        verifyPaid(order);
    }
}
