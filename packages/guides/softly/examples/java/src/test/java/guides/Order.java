package guides;

import java.util.List;

/** An order of the example shop. */
// guide:order
public record Order(int id, String status, double total, String currency, List<String> items) {}
// guide:end
