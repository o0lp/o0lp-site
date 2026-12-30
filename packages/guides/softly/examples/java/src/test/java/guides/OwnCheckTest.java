package guides;

import static com.o0lp.softly.Softly.verify;
import static guides.OrderChecks.verifyPaid;

import java.util.List;
import org.junit.jupiter.api.Test;

class OwnCheckTest {
    // guide:use-own-check
    @Test
    void paysTheOrder() {
        var order = new Order(42, "paid", 10, "EUR", List.of("tea"));

        verifyPaid(order);
        verify(order.currency()).isEqualTo("EUR");
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("own-checks", shop.PaymentTest.class);
    }
}
