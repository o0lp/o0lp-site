package guides;

import static com.o0lp.softly.Softly.verify;

import com.google.gson.Gson;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;

class ApiResponseTest {
    @Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("check-api-response", shop.MissingProductTest.class);
    }

    private final HttpClient http = HttpClient.newHttpClient();

    // guide:check-some-fields
    @Test
    void returnsTheFieldsThatMatter() throws Exception {
        var request = HttpRequest.newBuilder(URI.create(Practice.API + "/products/1")).build();
        var response = http.send(request, BodyHandlers.ofString());

        // With Gson, or the JSON library of your project.
        var product = new Gson().fromJson(response.body(), Product.class);
        verify(product.name()).isEqualTo("Canvas Backpack");
        verify(product.price()).isGreaterThan(0);
        verify(product.stock()).isGreaterThan(0);
    }

    record Product(String name, double price, int stock) {}
    // guide:end

    // guide:ignore-fields
    @Test
    void createsATodo() throws Exception {
        var request = HttpRequest.newBuilder(URI.create(Practice.API + "/todos"))
                .header("X-Sandbox-Id", Practice.SANDBOX)
                .header("Content-Type", "application/json")
                .POST(BodyPublishers.ofString("{ \"title\": \"Buy tea\" }"))
                .build();
        var response = http.send(request, BodyHandlers.ofString());

        var expected = """
                { "title": "Buy tea", "status": "todo", "priority": "medium", "dueDate": null, "version": 1 }""";
        verify(response.body(), "the new todo").isJsonEquivalentTo(expected, "id", "createdAt", "updatedAt");
    }
    // guide:end
}
