using NUnit.Framework;
using Softly;
using Softly.Extensions;
using Softly.Logging;
using Softly.NUnit;

public sealed class StopEarlyTests : SoftlyNUnitTest
{
    private static Order? Find(int id) => id == 42 ? new(42, "paid", 10m, "EUR", ["tea"]) : null;

    // guide:fail-hard
    [Test]
    public void NeedsAnOrder()
    {
        Order? order = Find(42);

        Assertions.Verify(order, failHard: true).IsNotNull("order 42");

        order!.Status.IsEqualTo("paid");
        order.Total.IsEqualTo(10m);
    }
    // guide:end

    // guide:soft-step
    [Test]
    public void ShopsInTwoSteps()
    {
        Assertions.Soft(() =>
        {
            var order = Find(42)!;
            order.Status.IsEqualTo("paid");
            order.Currency.IsEqualTo("EUR");
        }, "find the order");

        // Runs only when nothing in the first step failed.
        Find(42)!.Items.ContainsValue("tea", "items to send");
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("stop-early", () =>
    {
        Order? order = Find(7);
        Assertions.Verify(order, failHard: true).IsNotNull("order 7");
        order!.Status.IsEqualTo("paid");
    });
}
