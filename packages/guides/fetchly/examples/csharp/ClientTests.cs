using Fetchly;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

// guide:share-client
[SetUpFixture]
public sealed class Api
{
    private static HttpClient? _http;

    public static FetchlyClient Client { get; private set; } = null!;

    [OneTimeSetUp]
    public void Open()
    {
        _http = new HttpClient { BaseAddress = new Uri(Practice.Api), Timeout = TimeSpan.FromSeconds(20) };
        _http.DefaultRequestHeaders.Add("Accept", "application/json");
        _http.DefaultRequestHeaders.Add("X-Sandbox-Id", Practice.Sandbox);
        Client = new FetchlyClient(_http);
    }

    [OneTimeTearDown]
    public void Close() => _http?.Dispose();
}

public sealed record Product(int Id, string Name, decimal Price);

[Parallelizable(ParallelScope.All)]
public sealed class ParallelTests : SoftlyNUnitTest
{
    [Test]
    public async Task ReadsAProduct()
    {
        using var product = await new ServiceRequest { Client = Api.Client, Route = "products/1" }.ExecuteAsync<Product>();
        product.Data!.Name.IsEqualTo("Canvas Backpack");
    }

    [Test]
    public async Task ListsProducts()
    {
        using var products = await new ServiceRequest { Client = Api.Client, Route = "products" }.ExecuteAsync();
        products.HttpStatusCode.IsOk();
    }
}
// guide:end
