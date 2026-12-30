package shop;

import static com.o0lp.softly.Softly.verify;

import java.util.List;
import org.junit.jupiter.api.Test;

public class ProductListTest {
    @Test
    void sortsTheProducts() {
        var products = List.of("cup", "tea", "tea");
        verify(products, "products in order").isEqualTo(List.of("cup", "spoon", "tea"));
        verify(products, "products").hasNoDuplicates();
    }
}
