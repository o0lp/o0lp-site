package guides;

// guide:create-and-delete
import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import java.util.Map;
import org.junit.jupiter.api.Test;

class CreateAndDeleteTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    @Test
    void createsReadsAndDeletesATodo() {
        // Create
        var created = api.post("todos", it -> it.json(Map.of("title", "Buy tea", "priority", "high")));
        var todo = created.ensureSuccess().json(Todo.class);
        verify(created).isCreated();
        verify(todo.status()).isEqualTo("todo");

        // Read
        var read = api.get("todos/{id}", it -> it.path("id", todo.id()));
        verify(read.json(Todo.class), "the todo that was read").isEquivalentTo(todo);

        // Delete
        var deleted = api.delete("todos/{id}", it -> it.path("id", todo.id()));
        verify(deleted).isNoContent();

        // It is gone
        var gone = api.get("todos/{id}", it -> it.path("id", todo.id()));
        verify(gone).isNotFound();
    }
}
// guide:end
