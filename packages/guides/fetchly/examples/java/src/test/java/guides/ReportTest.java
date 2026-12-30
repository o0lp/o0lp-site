package guides;

import static com.o0lp.softly.Softly.verify;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.o0lp.fetchly.Client;
import com.o0lp.fetchly.StatusException;
import com.o0lp.softly.Softly;
import org.junit.jupiter.api.Test;

class ReportTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:report-failure
    @Test
    void showsTheExchangeOfAFailure() {
        var response = api.get("products/1", it -> it.header("Authorization", "Bearer my-secret-token"));
        Softly.addReportSection("Request and response", () -> response.toBugReport("200 OK"));

        verify(response).isOk();
        verify(response.text()).containsText("Canvas Backpack");
    }
    // guide:end

    @Test
    void showsTheReport() throws Exception {
        var response = api.get("products/999", it -> it.header("Authorization", "Bearer my-secret-token"));
        Output.check("report-failure", response.toBugReport("200 OK"));
        Output.check("ensure-success", assertThrows(StatusException.class, response::ensureSuccess).getMessage());
    }
}
