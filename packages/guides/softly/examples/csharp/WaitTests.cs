using System.Net.Http.Json;
using NUnit.Framework;
using Softly;
using Softly.Extensions;
using Softly.NUnit;

public sealed class WaitTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new() { BaseAddress = new Uri(Shop.Url) };

    // guide:wait-for-change
    [Test]
    public async Task ShipsTheOrder()
    {
        using var created = await Client.PostAsJsonAsync("orders", new { items = new[] { "tea" } });
        var order = await created.Content.ReadFromJsonAsync<Order>();
        using var shipping = await Client.PostAsync($"orders/{order!.Id}/ship", null);

        await Assertions.EventuallyAsync(
            async () => (await Client.GetFromJsonAsync<Order>($"orders/{order.Id}"))?.Status == "shipped",
            timeout: TimeSpan.FromSeconds(10),
            message: "the order is shipped",
            pollInterval: TimeSpan.FromMilliseconds(100));
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("wait-for-change", () =>
        Assertions.EventuallyAsync(() => false, TimeSpan.FromMilliseconds(200), "the order is shipped", TimeSpan.FromMilliseconds(100)));
}
