package guides;

import static com.o0lp.softly.Softly.verify;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ListTest {
    // guide:check-lists
    @Test
    void sortsTheProducts() {
        var products = List.of("cup", "spoon", "tea");

        verify(products, "products").hasCount(3);
        verify(products, "products in order").isEqualTo(List.of("cup", "spoon", "tea"));
        verify(products, "products in any order").hasSameItemsAs(List.of("tea", "cup", "spoon"));
        verify(products, "the two that we need").containsAll(List.of("tea", "cup"));
        verify(products, "products").hasNoDuplicates();
        verify(products, "sorted by name").isInOrder();
    }
    // guide:end

    // guide:check-every-item
    @Test
    void checksEveryPrice() {
        var prices = List.of(4.50, 12.0, 0.99);

        verify(prices, "prices").isNotEmpty();
        verify(prices, "every price is above zero").<Double>allSatisfy(price -> price > 0);
        verify(prices, "no price is above 100").<Double>noneSatisfy(price -> price > 100);
    }
    // guide:end

    // guide:check-each-item
    @Test
    void checksEachOrder() {
        var orders = List.of(
                new Order(1, "paid", 10, "EUR", List.of("tea")), new Order(2, "paid", 5, "EUR", List.of("cup")));

        for (var order : orders) {
            verify(order.total(), "total of order " + order.id()).isGreaterThan(0);
            verify(order.items(), "items of order " + order.id()).isNotEmpty();
        }
    }
    // guide:end

    // guide:check-dictionary
    @Test
    void countsTheStock() {
        var stock = Map.of("tea", 12, "cup", 3);

        verify(stock, "stock").hasKey("tea");
        verify(stock, "cups in stock").hasEntry("cup", 3);
        verify(stock, "stock").doesNotHaveKey("spoon");
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("check-lists", shop.ProductListTest.class);
    }
}
