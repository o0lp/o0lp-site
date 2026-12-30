using Waitr;

public class ReportTests
{
    [Test]
    public async Task ReportIsMade()
    {
        var id = await Reports.StartAsync();

        var waiter = new Waiter(
            timeout: TimeSpan.FromSeconds(10),
            interval: TimeSpan.FromMilliseconds(100))
        {
            Description = "the report to be ready",
        };
        await waiter.UntilAsync(_ => Reports.IsReadyAsync(id));
    }
}
