package guides;

import static com.o0lp.softly.Softly.verify;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.o0lp.softly.Softly;
import com.o0lp.softly.SoftlyError;
import java.nio.file.Files;
import org.junit.jupiter.api.Test;

class OrderPageTest extends EvidenceTest {
    // guide:use-evidence
    @Test
    void showsTheTotal() {
        lastBody = "<h1>Order 42</h1><p>Total: 10 EUR</p>";

        verify(lastBody, "order page").containsText("Total: 10 EUR");
    }
    // guide:end

    @Test
    void savesTheBodyOfAFailure() throws Exception {
        lastBody = "nothing";
        assertThrows(SoftlyError.class, () -> Softly.softScope(() -> verify(lastBody).containsText("Total")));
        assertEquals("nothing", Files.readString(lastFile));
    }
}
