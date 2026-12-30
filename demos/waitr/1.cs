public class ReportTests
{
    [Test]
    public async Task ReportIsMade()
    {
        var id = await Reports.StartAsync();

        // Long enough, we hope.
        Thread.Sleep(10_000);

        Assert.That(await Reports.IsReadyAsync(id));
    }
}
