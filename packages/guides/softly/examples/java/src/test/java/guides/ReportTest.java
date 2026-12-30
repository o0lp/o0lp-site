package guides;

// guide:wait-for-change
import static com.o0lp.softly.Softly.verify;

import com.google.gson.Gson;
import com.o0lp.waitr.Waiter;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class ReportTest {
    record Job(String id, String status) {}

    @Test
    void finishesTheReport() throws Exception {
        var start = request("jobs").POST(BodyPublishers.ofString("{ \"durationMs\": 1000 }"));
        var job = send(start);

        var isFinished = Waiter.upTo(Duration.ofSeconds(10))
                .every(Duration.ofMillis(200))
                .tryUntil(() -> send(request("jobs/" + job.id())).status().equals("succeeded"));

        verify(isFinished, "the report is finished").isTrue();
    }

    private static HttpRequest.Builder request(String route) {
        return HttpRequest.newBuilder(URI.create(Practice.API + "/" + route))
                .header("X-Sandbox-Id", Practice.SANDBOX)
                .header("Content-Type", "application/json");
    }

    private static Job send(HttpRequest.Builder request) throws IOException, InterruptedException {
        var response = HttpClient.newHttpClient().send(request.build(), BodyHandlers.ofString());
        return new Gson().fromJson(response.body(), Job.class);
    }
}
// guide:end
