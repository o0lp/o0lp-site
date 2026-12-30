using NUnit.Framework;

// guide:create-and-delete
using Fetchly;
using Fetchly.Extensions;
using Softly.Extensions;
using Softly.NUnit;

public sealed class OrderTests : SoftlyNUnitTest
{
    [Test]
    public async Task CreatesReadsAndDeletesAnOrder()
    {
        // Create
        using var created = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders", Method = HttpMethod.Post }
            .WithJsonBody(new { items = new[] { "tea", "cup" } })
            .ExecuteAsync<Order>();
        created.Response.EnsureSuccess();
        var id = created.Data!.Id.ToString();
        created.Response.HttpStatusCode.IsCreated();
        created.Data.Status.IsEqualTo("open");

        // Read
        using var read = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders/{id}" }
            .WithPathParam("id", id)
            .ExecuteAsync<Order>();
        read.Data.IsEquivalentTo(created.Data, "the order that was read");

        // Delete
        using var deleted = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders/{id}", Method = HttpMethod.Delete }
            .WithPathParam("id", id)
            .ExecuteAsync();
        deleted.HttpStatusCode.IsNoContent();

        // It is gone
        using var gone = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders/{id}" }
            .WithPathParam("id", id)
            .ExecuteAsync();
        gone.HttpStatusCode.IsNotFound();
    }
}
// guide:end
