using System.Diagnostics;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

// guide:own-check
[StackTraceHidden]
public static class OrderChecks
{
    /// <summary>Checks everything that must be true of a paid order.</summary>
    public static Order IsPaid(this Order order, string? name = null)
    {
        name ??= $"order {order.Id}";
        order.Status.IsEqualTo("paid", $"status of {name}");
        order.Total.IsGreaterThan(0, $"total of {name}");
        order.Items.IsNotEmpty($"items of {name}");
        return order;
    }
}
// guide:end

public sealed class OwnCheckTests : SoftlyNUnitTest
{
    // guide:use-own-check
    [Test]
    public void PaysTheOrder()
    {
        var order = new Order(42, "paid", 10m, "EUR", ["tea"]);

        order.IsPaid();
        order.Currency.IsEqualTo("EUR");
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("own-checks", () =>
    {
        var order = new Order(42, "open", 0m, "EUR", ["tea"]);
        order.IsPaid();
    });
}
