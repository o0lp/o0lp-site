package guides;

import static com.o0lp.softly.Softly.verify;

import com.o0lp.fetchly.Client;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import org.junit.jupiter.api.Test;

class FilesTest {
    private final Client api = new Client(Practice.API, it -> it.header("X-Sandbox-Id", Practice.SANDBOX));

    // guide:send-files
    record Upload(List<SentFile> files) {}

    record SentFile(String name, String type, String sha256) {}

    @Test
    void receivesTheFileAsItWas() throws Exception {
        var sent = "Tea, 2 boxes".getBytes(StandardCharsets.UTF_8);

        var uploaded = api.post(
                "uploads", it -> it.form("title", "Delivery note").file("file", "note.txt", sent, "text/plain"));

        var file = uploaded.ensureSuccess().json(Upload.class).files().get(0);
        verify(file.name()).isEqualTo("note.txt");
        verify(file.type()).isEqualTo("text/plain");
        var checksum = MessageDigest.getInstance("SHA-256").digest(sent);
        verify(file.sha256(), "checksum of the content").isEqualTo(HexFormat.of().formatHex(checksum));
    }
    // guide:end

    // guide:download-file
    @Test
    void downloadsTheNotes() {
        var downloaded = api.get("downloads/notes.txt");

        verify(downloaded).isOk();
        verify(downloaded.header("Content-Disposition")).containsText("notes.txt");
        var expected = "These notes came from a practice download.\n".getBytes(StandardCharsets.UTF_8);
        verify(downloaded.body(), "content of the file").isEqualTo(expected);
    }
    // guide:end
}
