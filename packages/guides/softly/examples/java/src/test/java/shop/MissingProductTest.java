package shop;

import static com.o0lp.softly.Softly.verify;

import guides.Practice;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;

public class MissingProductTest {
    @Test
    void returnsTheProduct() throws Exception {
        var request = HttpRequest.newBuilder(URI.create(Practice.API + "/products/999")).build();
        var response = HttpClient.newHttpClient().send(request, BodyHandlers.ofString());

        verify(response, "product status").isSuccessStatus();
        var type = response.headers().firstValue("Content-Type").orElse("");
        verify(type, "product format").startsWithText("application/json");
        verify(response.headers().map(), "product caching").hasKey("Cache-Control");
    }
}
