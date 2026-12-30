package shop;

import static com.o0lp.softly.Softly.verifyThrows;

import guides.Cart;
import org.junit.jupiter.api.Test;

public class CartTest {
    @Test
    void refusesACountOfZero() {
        var cart = new Cart();
        verifyThrows(IllegalArgumentException.class, () -> cart.add("tea", 1));
    }
}
