using NUnit.Framework;
using Softly.NUnit;
using Waitr;

public sealed class MessageTests : SoftlyNUnitTest
{
    // guide:clear-message
    private static async Task WaitForStockAsync(Func<int> readStock)
    {
        var last = 0;
        var waiter = new Waiter(TimeSpan.FromMilliseconds(500), TimeSpan.FromMilliseconds(200))
        {
            Description = "at least 5 cups in stock",
        };

        if (!await waiter.TryUntilAsync(() => (last = readStock()) >= 5))
        {
            Assert.Fail($"Waited {waiter.Timeout.TotalSeconds} s for {waiter.Description}, but the last count was {last}.");
        }
    }
    // guide:end

    [Test]
    public Task WaitsForStock() => WaitForStockAsync(() => 6);

    [Test]
    public async Task ShowsTheReport()
    {
        var waiter = new Waiter(TimeSpan.FromMilliseconds(500), TimeSpan.FromMilliseconds(200)) { Description = "at least 5 cups in stock" };
        Output.Is("clear-message", (await Assert.ThrowsAsync<TimeoutException>(() => waiter.UntilAsync(() => false)))!.Message);
        using (new NUnit.Framework.Internal.TestExecutionContext.IsolatedContext())
        {
            Output.Is("last-value", (await Assert.ThrowsAsync<AssertionException>(() => WaitForStockAsync(() => 3)))!.Message);
        }
    }
}
