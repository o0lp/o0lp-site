using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class ListTests : SoftlyNUnitTest
{
    // guide:check-lists
    [Test]
    public void SortsTheProducts()
    {
        string[] products = ["cup", "spoon", "tea"];

        products.HasCount(3, "products");
        products.SequenceEquals(["cup", "spoon", "tea"], "products in order");
        products.HasSameItemsAs(["tea", "cup", "spoon"], "products in any order");
        products.ContainsAll(["tea", "cup"], "the two that we need");
        products.HasNoDuplicates("products");
        products.IsInOrder("sorted by name");
    }
    // guide:end

    // guide:check-every-item
    [Test]
    public void ChecksEveryPrice()
    {
        decimal[] prices = [4.50m, 12m, 0.99m];

        prices.IsNotEmpty("prices");
        prices.AllSatisfy(price => price > 0, "every price is above zero");
        prices.NoneSatisfy(price => price > 100, "no price is above 100");
    }
    // guide:end

    // guide:check-each-item
    [Test]
    public void ChecksEachOrder()
    {
        Order[] orders = [new(1, "paid", 10m, "EUR", ["tea"]), new(2, "paid", 5m, "EUR", ["cup"])];

        foreach (var order in orders)
        {
            order.Total.IsGreaterThan(0, $"total of order {order.Id}");
            order.Items.IsNotEmpty($"items of order {order.Id}");
        }
    }
    // guide:end

    // guide:check-dictionary
    [Test]
    public void CountsTheStock()
    {
        var stock = new Dictionary<string, int> { ["tea"] = 12, ["cup"] = 3 };

        stock.HasKey("tea", "stock");
        stock.HasEntry("cup", 3, "cups in stock");
        stock.DoesNotHaveKey("spoon", "stock");
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("check-lists", () =>
    {
        string[] products = ["cup", "tea", "tea"];
        products.SequenceEquals(["cup", "spoon", "tea"], "products in order");
        products.HasNoDuplicates("products");
    });
}
