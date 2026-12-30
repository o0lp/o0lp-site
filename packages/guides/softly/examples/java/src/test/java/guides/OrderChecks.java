package guides;

// guide:own-check
import static com.o0lp.softly.Softly.verify;

public final class OrderChecks {
    private OrderChecks() {}

    /** Checks everything that must be true of a paid order. */
    public static Order verifyPaid(Order order) {
        var name = "order " + order.id();
        verify(order.status(), "status of " + name).isEqualTo("paid");
        verify(order.total(), "total of " + name).isGreaterThan(0);
        verify(order.items(), "items of " + name).isNotEmpty();
        return order;
    }
}
// guide:end
