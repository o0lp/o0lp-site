using Fetchly;
using Fetchly.Extensions;

public class ProductTests
{
    [Test]
    public async Task AddsAProduct()
    {
        var token = await Shop.SignInAsync();
        var mug = new
        {
            name = "Mug", category = "Home", price = 9,
        };

        using var result = await new ServiceRequest
        {
            Method = HttpMethod.Post,
            Route = Shop.Api + "products",
        }
        .WithHeader("X-Sandbox-Id", "fetchly-demo")
        .WithBearerToken(token)
        .WithJsonBody(mug)
        .ExecuteAsync<Product>();

        Assert.That(result.Data!.Name, Is.EqualTo("Mug"));
    }

    record Product(int Id, string Name, decimal Price);
}
