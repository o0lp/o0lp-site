package guides;

import org.junit.jupiter.api.Test;

class MenuTest {
    // guide:use-settings
    @Test
    void opensTheMenu() {
        var opensAt = System.nanoTime() + 100_000_000;

        Waits.SHORT.describedAs("the menu to open").until(() -> System.nanoTime() > opensAt);
    }
    // guide:end
}
