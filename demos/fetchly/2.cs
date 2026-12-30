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
            name = "Mug", category = "Home", price = -9,
        };

        using var response = await new ServiceRequest
        {
            Method = HttpMethod.Post,
            Route = Shop.Api + "products",
        }
        .WithHeader("X-Sandbox-Id", "fetchly-demo")
        .WithBearerToken(token)
        .WithJsonBody(mug)
        .ExecuteAsync();

        if (!response.IsSuccessStatusCode)
            Assert.Fail(response.ToDiagnosticString(
                includeBodies: true));
    }
}
