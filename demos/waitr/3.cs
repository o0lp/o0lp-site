using Waitr;
using Waitr.Diagnostics;

public class ReportTests
{
    [Test]
    public async Task ReportIsMade()
    {
        var id = await Reports.StartAsync();

        var waiter = new Waiter(
            timeout: TimeSpan.FromSeconds(1),
            interval: TimeSpan.FromMilliseconds(100))
        {
            Description = "the report to be ready",
        };
        try
        {
            await waiter.UntilValueAsync(
                _ => Reports.StatusAsync(id),
                status => status == "succeeded");
        }
        catch (TimeoutException late)
        {
            Assert.Fail(WaitReport.From(late)!.ToBugReport());
        }
    }
}
