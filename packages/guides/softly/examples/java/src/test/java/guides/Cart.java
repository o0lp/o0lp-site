package guides;

import java.util.concurrent.CompletableFuture;

// guide:cart
public class Cart {
    public void add(String product, int count) {
        if (count < 1) throw new IllegalArgumentException("The count must be at least 1.");
    }

    public CompletableFuture<Void> pay() {
        return CompletableFuture.failedFuture(new IllegalStateException("The cart is empty."));
    }
}
// guide:end
