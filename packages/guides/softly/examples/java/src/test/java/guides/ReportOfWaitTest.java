package guides;

class ReportOfWaitTest {
    @org.junit.jupiter.api.Test
    void showsTheReport() throws Exception {
        Output.checkFailingTest("wait-for-change", shop.ReportTest.class);
    }
}
