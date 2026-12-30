package guides;

// guide:hide-secrets
import com.o0lp.softly.Softly;

public abstract class CustomerTest {
    static {
        // Customer numbers look like C-123456. They are personal, so no report may show one.
        Softly.configure(it -> it.redact(text -> text.replaceAll("C-\\d{6}", "C-***")));
    }
}
// guide:end
