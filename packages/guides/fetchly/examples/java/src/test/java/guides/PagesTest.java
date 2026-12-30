package guides;

import static com.o0lp.softly.Softly.verify;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.o0lp.fetchly.Client;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class PagesTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:read-pages
    record EmployeePage(List<Employee> items, int pages) {}

    record Employee(int id) {}

    @Test
    void listsEveryEmployeeOnce() {
        var ids = new ArrayList<Integer>();
        var pages = 1;
        for (var page = 1; page <= pages; page++) {
            assertTrue(page < 50, "The list never ends.");
            var number = page;
            var response = api.get("employees", it -> it.query("limit", 40).query("page", number));
            var result = response.ensureSuccess().json(EmployeePage.class);
            result.items().forEach(employee -> ids.add(employee.id()));
            pages = result.pages();
        }

        verify(ids, "employees").hasCount(100);
        verify(ids, "employee numbers").hasNoDuplicates();
        verify(ids, "employee numbers").isInOrder();
    }
    // guide:end
}
