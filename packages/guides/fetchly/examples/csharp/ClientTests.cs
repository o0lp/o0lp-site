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
        _http = new HttpClient { BaseAddress = new Uri(Shop.Url), Timeout = TimeSpan.FromSeconds(20) };
        _http.DefaultRequestHeaders.Add("Accept", "application/json");
        Client = new FetchlyClient(_http);
    }

    [OneTimeTearDown]
    public void Close() => _http?.Dispose();
}

[Parallelizable(ParallelScope.All)]
public sealed class ParallelTests : SoftlyNUnitTest
{
    [Test]
    public async Task ReadsAnOrder()
    {
        using var order = await new ServiceRequest { Client = Api.Client, Route = "orders/42" }.ExecuteAsync<Order>();
        order.Data!.Status.IsEqualTo("paid");
    }

    [Test]
    public async Task ListsOrders()
    {
        using var orders = await new ServiceRequest { Client = Api.Client, Route = "orders" }.ExecuteAsync();
        orders.HttpStatusCode.IsOk();
    }
}
// guide:end
