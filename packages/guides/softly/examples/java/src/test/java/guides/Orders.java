package guides;

import java.util.List;
import java.util.Optional;

public final class Orders {
    private Orders() {}

    public static Order save() {
        return new Order(108, "paid", 10, "EUR", List.of("tea", "cup"));
    }

    public static Optional<Order> find(int id) {
        return id == 42 ? Optional.of(new Order(42, "paid", 10, "EUR", List.of("tea"))) : Optional.empty();
    }
}
