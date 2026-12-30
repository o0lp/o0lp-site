package shop;

import static com.o0lp.softly.Softly.verify;

import guides.Order;
import java.util.List;
import org.junit.jupiter.api.Test;

public class SavedOrderTest {
    @Test
    void savesTheOrder() {
        var expected = new Order(108, "paid", 10, "EUR", List.of("tea", "cup"));
        var actual = new Order(108, "open", 10, "EUR", List.of("tea", "cup"));
        verify(actual, "saved order").isEquivalentTo(expected);
    }
}
