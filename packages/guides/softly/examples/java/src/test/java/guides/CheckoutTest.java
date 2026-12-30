package guides;

// guide:share-defaults
import static com.o0lp.softly.Softly.verify;

import com.o0lp.softly.Softly;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

abstract class ShopTest {
    static {
        Softly.configure(it -> it.maxDetailLength(2000));
    }

    @BeforeEach
    void openShop() {
        Softly.step("Open the shop");
    }
}

class CheckoutTest extends ShopTest {
    @Test
    void showsTheName() {
        verify("TEA", "name on the label").startsWithTextIgnoringCase("tea");
    }
}
// guide:end
