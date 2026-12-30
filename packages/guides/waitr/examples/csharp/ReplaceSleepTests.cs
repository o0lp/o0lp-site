using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;
using Waitr;

public sealed class ReplaceSleepTests : SoftlyNUnitTest
{
    // guide:background-job
    private sealed class Export
    {
        public bool IsDone { get; private set; }

        public void Start() => _ = Task.Run(async () =>
        {
            await Task.Delay(200);
            IsDone = true;
        });
    }
    // guide:end

    // guide:replace-sleep
    [Test]
    public async Task FinishesTheExport()
    {
        var export = new Export();
        export.Start();

        await Wait.UntilAsync(
            () => export.IsDone,
            timeout: TimeSpan.FromSeconds(10),
            interval: TimeSpan.FromMilliseconds(50));
    }
    // guide:end

    // guide:wait-for-api
    [Test]
    public async Task ShipsTheOrder()
    {
        using var created = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders", Method = HttpMethod.Post }
            .WithJsonBody(new { items = new[] { "tea" } })
            .ExecuteAsync<Order>();
        created.Response.EnsureSuccess();
        var id = created.Data!.Id.ToString();
        using var shipping = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders/{id}/ship", Method = HttpMethod.Post }
            .WithPathParam("id", id)
            .ExecuteAsync();
        shipping.EnsureSuccess();

        var waiter = new Waiter(TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(100))
        {
            Description = $"order {id} to ship",
        };
        var order = await waiter.UntilValueAsync(
            async token =>
            {
                using var read = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders/{id}" }
                    .WithPathParam("id", id)
                    .ExecuteAsync<Order>(token);
                read.Response.EnsureSuccess();
                return read.Data!;
            },
            order => order.Status == "shipped");

        order.Items.HasCount(1, "items that were sent");
    }
    // guide:end
}
