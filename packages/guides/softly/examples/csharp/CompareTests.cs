using NUnit.Framework;
using Softly;
using Softly.Extensions;
using Softly.NUnit;

public sealed class CompareTests : SoftlyNUnitTest
{
    private static Order Saved() => new(108, "paid", 10m, "EUR", ["tea", "cup"]);

    // guide:compare-objects
    [Test]
    public void SavesTheOrder()
    {
        var expected = new Order(108, "paid", 10m, "EUR", ["tea", "cup"]);

        Order actual = Saved();

        actual.IsEquivalentTo(expected, "saved order");
    }
    // guide:end

    // guide:compare-ignoring
    [Test]
    public void SavesEverythingButTheNumber()
    {
        var expected = new Order(0, "paid", 10m, "EUR", ["tea", "cup"]);

        Saved().IsEquivalentToIgnoring(expected, ["Id"], "saved order");
    }
    // guide:end

    // guide:compare-part
    [Test]
    public void SavesTheParts()
    {
        var actual = Saved();

        new { actual.Status, actual.Total }.IsEquivalentTo(new { Status = "paid", Total = 10m }, "status and total");
    }
    // guide:end

    // guide:compare-same
    [Test]
    public void KeepsOneBasket()
    {
        var basket = new List<string>();
        var again = basket;

        Assertions.Verify((object)again).AreSame(basket, "the same basket");
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("compare-objects", () =>
    {
        var expected = new Order(108, "paid", 10m, "EUR", ["tea", "cup"]);
        var actual = Saved() with { Status = "open" };
        actual.IsEquivalentTo(expected, "saved order");
    });
}
