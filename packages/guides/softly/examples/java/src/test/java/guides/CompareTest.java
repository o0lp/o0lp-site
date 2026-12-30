package guides;

import static com.o0lp.softly.Softly.verify;
import static guides.Orders.save;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class CompareTest {
    // guide:compare-objects
    @Test
    void savesTheOrder() {
        var expected = new Order(108, "paid", 10, "EUR", List.of("tea", "cup"));

        var actual = save();

        verify(actual, "saved order").isEquivalentTo(expected);
    }
    // guide:end

    // guide:compare-ignoring
    @Test
    void savesEverythingButTheNumber() {
        var expected = new Order(0, "paid", 10, "EUR", List.of("tea", "cup"));

        verify(save(), "saved order").isEquivalentTo(expected, "id");
    }
    // guide:end

    // guide:compare-part
    @Test
    void savesTheParts() {
        var actual = save();

        var part = Map.of("status", actual.status(), "total", actual.total());
        verify(part, "status and total").isEquivalentTo(Map.of("status", "paid", "total", 10));
    }
    // guide:end

    // guide:compare-same
    @Test
    void keepsOneBasket() {
        var basket = new ArrayList<String>();
        var again = basket;

        verify(again, "the same basket").isSameAs(basket);
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("compare-objects", shop.SavedOrderTest.class);
    }
}
