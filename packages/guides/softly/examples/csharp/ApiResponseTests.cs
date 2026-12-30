using System.Net.Http.Json;
using NUnit.Framework;

// guide:check-api-response
using Softly.Extensions;
using Softly.NUnit;

public sealed class ProductApiTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new()
    {
        BaseAddress = new Uri(Practice.Api),
        DefaultRequestHeaders = { { "X-Sandbox-Id", Practice.Sandbox } },
    };

    [Test]
    public async Task ReturnsTheBackpack()
    {
        using var response = await Client.GetAsync("products/1");

        response.IsSuccess("product status");
        response.HasContentType("application/json", "product format");

        var body = await response.Content.ReadAsStringAsync();
        body.IsJsonEquivalentTo("""
            {
              "id": 1,
              "version": 1,
              "createdAt": "2026-01-01T09:00:00.000Z",
              "updatedAt": "2026-01-01T09:00:00.000Z",
              "name": "Canvas Backpack",
              "category": "Bags",
              "price": 59.99,
              "stock": 25,
              "rating": 4.6,
              "description": "Water-resistant 20 litre backpack with a padded laptop sleeve."
            }
            """, message: "product body");
    }
}
// guide:end

[Explicit("Fails on purpose")]
public sealed class WrongProductApiTests
{
    private static readonly HttpClient Client = new()
    {
        BaseAddress = new Uri(Practice.Api),
        DefaultRequestHeaders = { { "X-Sandbox-Id", Practice.Sandbox } },
    };

    public static async Task ReportsAMissingProduct()
    {
        using var response = await Client.GetAsync("products/999");

        response.IsSuccess("product status");
        response.HasContentType("application/json", "product format");
        response.HasHeader("Cache-Control", "product caching");
    }
}

public sealed class FieldTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new()
    {
        BaseAddress = new Uri(Practice.Api),
        DefaultRequestHeaders = { { "X-Sandbox-Id", Practice.Sandbox } },
    };

    // guide:check-some-fields
    public sealed record Product(int Id, string Name, decimal Price, int Stock);

    [Test]
    public async Task ReturnsTheFieldsThatMatter()
    {
        var product = await Client.GetFromJsonAsync<Product>("products/1");

        product.IsNotNull("product");
        product!.Name.IsEqualTo("Canvas Backpack");
        product.Price.IsGreaterThan(0);
        product.Stock.IsGreaterThan(0);
    }
    // guide:end

    // guide:ignore-fields
    [Test]
    public async Task CreatesATodo()
    {
        using var response = await Client.PostAsJsonAsync("todos", new { title = "Buy tea" });

        var body = await response.Content.ReadAsStringAsync();
        body.IsJsonEquivalentTo(
            """{ "title": "Buy tea", "status": "todo", "priority": "medium", "dueDate": null, "version": 1 }""",
            ignoreMembers: ["id", "createdAt", "updatedAt"]);
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("check-api-response", WrongProductApiTests.ReportsAMissingProduct);
}
