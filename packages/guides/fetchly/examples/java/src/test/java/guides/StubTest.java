package guides;

import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import com.o0lp.fetchly.Reply;
import java.util.List;
import org.junit.jupiter.api.Test;

class StubTest {
    // guide:use-stub
    record Product(int id, String name, double price) {}

    @Test
    void asksForTheRightProduct() {
        var server = new StubServer(Reply.of(200, """
                { "id": 42, "name": "Teapot", "price": 24.5 }"""));
        var shop = new Client("https://shop.example", it -> it.transport(server));

        var response = shop.get("products/{id}", it -> it.path("id", 42));

        verify(server.asked, "addresses that were asked").isEqualTo(List.of("https://shop.example/products/42"));
        verify(response.json(Product.class).name()).isEqualTo("Teapot");
    }
    // guide:end
}
