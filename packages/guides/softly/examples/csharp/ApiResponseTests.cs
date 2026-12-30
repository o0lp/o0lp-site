using System.Net.Http.Json;
using NUnit.Framework;

// guide:check-api-response
using Softly.Extensions;
using Softly.NUnit;

public sealed class OrderApiTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new() { BaseAddress = new Uri(Shop.Url) };

    [Test]
    public async Task ReturnsThePaidOrder()
    {
        using var response = await Client.GetAsync("orders/42");

        response.IsSuccess("order status");
        response.HasContentType("application/json", "order format");

        var body = await response.Content.ReadAsStringAsync();
        body.IsJsonEquivalentTo("""
            { "id": 42, "status": "paid", "total": 10, "currency": "EUR", "items": ["tea", "cup", "spoon"] }
            """, message: "order body");
    }
}
// guide:end

[Explicit("Fails on purpose")]
public sealed class WrongOrderApiTests
{
    private static readonly HttpClient Client = new() { BaseAddress = new Uri(Shop.Url) };

    public static async Task ReportsAMissingOrder()
    {
        using var response = await Client.GetAsync("orders/7");

        response.IsSuccess("order status");
        response.HasContentType("application/json", "order format");
        response.HasHeader("ETag", "order version");
    }
}

public sealed class FieldTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new() { BaseAddress = new Uri(Shop.Url) };

    // guide:check-some-fields
    [Test]
    public async Task ReturnsTheFieldsThatMatter()
    {
        var order = await Client.GetFromJsonAsync<Order>("orders/42");

        order.IsNotNull("order");
        order!.Status.IsEqualTo("paid");
        order.Total.IsGreaterThan(0);
        order.Items.HasCount(3, "items");
    }
    // guide:end

    // guide:ignore-fields
    [Test]
    public async Task ReturnsTheOrderWhateverItsNumber()
    {
        var body = await Client.GetStringAsync("orders/42");

        body.IsJsonEquivalentTo(
            """{ "status": "paid", "total": 10, "currency": "EUR", "items": ["tea", "cup", "spoon"] }""",
            ignoreMembers: ["id"]);
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("check-api-response", WrongOrderApiTests.ReportsAMissingOrder);
}
