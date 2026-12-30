package guides;

import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import com.o0lp.waitr.Waiter;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class ReplaceSleepTest {
    // guide:background-job
    static class Export {
        volatile boolean isDone;

        void start() {
            CompletableFuture.delayedExecutor(200, TimeUnit.MILLISECONDS).execute(() -> isDone = true);
        }
    }
    // guide:end

    // guide:replace-sleep
    @Test
    void finishesTheExport() {
        var job = new Export();
        job.start();

        Waiter.upTo(Duration.ofSeconds(10)).every(Duration.ofMillis(50)).until(() -> job.isDone);
    }
    // guide:end

    // guide:wait-for-api
    record Job(String id, String status, String result) {}

    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    @Test
    void finishesTheReport() {
        var started = api.post("jobs", it -> it.json(Map.of("durationMs", 1000)));
        var id = started.ensureSuccess().json(Job.class).id();

        var job = Waiter.upTo(Duration.ofSeconds(10))
                .describedAs("report " + id + " to finish")
                .until(
                        () -> api.get("jobs/{id}", it -> it.path("id", id)).ensureSuccess().json(Job.class),
                        current -> current.status().equals("succeeded"));

        verify(job.result()).isEqualTo("Report ready");
    }
    // guide:end
}
