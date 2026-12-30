package guides;

// guide:share-client-tests
import static com.o0lp.softly.Softly.verify;

import org.junit.jupiter.api.Test;

class ProductsTest {
    record Product(String name) {}

    @Test
    void readsAProduct() {
        var response = Api.CLIENT.get("products/1");
        verify(response.json(Product.class).name()).isEqualTo("Canvas Backpack");
    }

    @Test
    void listsProducts() {
        verify(Api.CLIENT.get("products")).isOk();
    }
}
// guide:end
