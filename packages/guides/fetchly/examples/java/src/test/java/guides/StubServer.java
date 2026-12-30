package guides;

// guide:stub-handler
import com.o0lp.fetchly.Reply;
import com.o0lp.fetchly.Request;
import com.o0lp.fetchly.Transport;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/** Answers every request itself, so that a test needs no network. */
final class StubServer implements Transport {
    final List<String> asked = new CopyOnWriteArrayList<>();
    private final Reply reply;

    StubServer(Reply reply) {
        this.reply = reply;
    }

    @Override
    public Reply send(Request request) {
        asked.add(request.url());
        return reply;
    }
}
// guide:end
