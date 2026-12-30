using System.Globalization;
using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class PageTests : SoftlyNUnitTest
{
    // guide:read-pages
    public sealed record OrderNumber(int Id);
    public sealed record OrderPage(OrderNumber[] Orders, int? NextPage);

    [Test]
    public async Task ListsEveryOrderOnce()
    {
        var ids = new List<int>();
        int? page = 1;
        for (var read = 0; page is not null; read++)
        {
            Assert.That(read, Is.LessThan(100), "The list never ends.");
            using var result = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders" }
                .WithQuery("page", page.Value.ToString(CultureInfo.InvariantCulture))
                .ExecuteAsync<OrderPage>();
            result.Response.EnsureSuccess();
            ids.AddRange(result.Data!.Orders.Select(order => order.Id));
            page = result.Data.NextPage;
        }

        ids.HasCount(25, "orders");
        ids.HasNoDuplicates("order numbers");
        ids.IsInOrder("order numbers");
    }
    // guide:end
}
