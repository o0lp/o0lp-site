package guides;

// guide:keep-evidence
import com.o0lp.softly.Failure;
import com.o0lp.softly.Softly;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;

abstract class EvidenceTest {
    /** What the test saw last. Set it before you check it. */
    protected String lastBody = "";

    protected Path lastFile;

    @BeforeEach
    void saveTheBodyOfEachFailure() {
        Softly.configure(it -> it.onFailure(this::saveBody));
    }

    @AfterEach
    void stopSaving() {
        Softly.configure(it -> it.onFailure(null));
    }

    private void saveBody(Failure failure) {
        try {
            lastFile = Files.createTempFile(Files.createDirectories(Path.of("target/evidence")), "body-", ".txt");
            Files.writeString(lastFile, lastBody);
            System.out.println("The page is saved in " + lastFile);
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
// guide:end
