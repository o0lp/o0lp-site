using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class ErrorTests : SoftlyNUnitTest
{
    // guide:check-errors
    public sealed record Problem(string Title, int Status, string? Field);

    [Test]
    public async Task RefusesAnEmptyOrder()
    {
        using var response = await new ServiceRequest { BaseUrl = Shop.Url, Route = "orders", Method = HttpMethod.Post }
            .WithJsonBody(new { items = Array.Empty<string>() })
            .ExecuteAsync();

        response.HttpStatusCode.IsBadRequest();
        var problem = response.ReadJson<Problem>();
        problem!.Field.IsEqualTo("items");
        problem.Title.ContainsText("at least one item");
    }
    // guide:end

    // guide:check-many-errors
    [TestCase("""{ "items": [] }""", 400)]
    [TestCase("{}", 400)]
    public async Task RefusesABadOrder(string body, int status)
    {
        var request = new ServiceRequest { BaseUrl = Shop.Url, Route = "orders", Method = HttpMethod.Post, Json = body };
        using var response = await request.ExecuteAsync();

        ((int)response.HttpStatusCode).IsEqualTo(status, $"status for {body}");
    }
    // guide:end
}
