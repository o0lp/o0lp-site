package guides;

// guide:check-api-response
import static com.o0lp.softly.Softly.verify;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;

class ProductApiTest {
    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void returnsTheBackpack() throws Exception {
        var request = HttpRequest.newBuilder(URI.create(Practice.API + "/products/1"))
                .header("X-Sandbox-Id", Practice.SANDBOX)
                .build();
        var response = http.send(request, BodyHandlers.ofString());

        verify(response, "product status").isSuccessStatus();
        var type = response.headers().firstValue("Content-Type").orElse("");
        verify(type, "product format").startsWithText("application/json");
        verify(response.body(), "product body").isJsonEquivalentTo("""
                {
                  "id": 1,
                  "version": 1,
                  "createdAt": "2026-01-01T09:00:00.000Z",
                  "updatedAt": "2026-01-01T09:00:00.000Z",
                  "name": "Canvas Backpack",
                  "category": "Bags",
                  "price": 59.99,
                  "stock": 25,
                  "rating": 4.6,
                  "description": "Water-resistant 20 litre backpack with a padded laptop sleeve."
                }
                """);
    }
}
// guide:end
