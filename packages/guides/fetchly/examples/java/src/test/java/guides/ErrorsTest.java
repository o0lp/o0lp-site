package guides;

import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ErrorsTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:check-errors
    record Problem(String title, List<FieldError> errors) {}

    record FieldError(String field, String message) {}

    @Test
    void refusesATodoWithoutATitle() {
        var response = api.post("todos", it -> it.json(Map.of("title", "")));

        verify(response).hasStatus(422);
        var problem = response.json(Problem.class);
        verify(problem.title()).isEqualTo("Validation failed");
        verify(problem.errors(), "fields that are wrong").isEqualTo(List.of(new FieldError("title", "Required.")));
    }
    // guide:end

    // guide:check-many-errors
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            { "title": "" }                              | 422
            { "title": "Buy tea", "priority": "huge" }   | 422
            {}                                           | 422
            { "title":                                   | 400
            """)
    void refusesWhatIsWrong(String body, int status) {
        var response = api.post("todos", it -> it.body(body).header("Content-Type", "application/json"));

        verify(response, "status for " + body).hasStatus(status);
    }
    // guide:end
}
