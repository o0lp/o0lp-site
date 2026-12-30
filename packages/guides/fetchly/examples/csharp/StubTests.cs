using System.Net;
using System.Text;
using Fetchly;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

// guide:stub-handler
/// <summary>Answers every request itself, so that a test needs no network.</summary>
public sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> answer) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var response = answer(request);
        response.RequestMessage = request;
        return Task.FromResult(response);
    }
}
// guide:end

public sealed class StubTests : SoftlyNUnitTest
{
    // guide:use-stub
    [Test]
    public async Task AsksForTheRightOrder()
    {
        Uri? asked = null;
        using var http = new HttpClient(new StubHandler(request =>
        {
            asked = request.RequestUri;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{ "id": 42, "status": "paid" }""", Encoding.UTF8, "application/json"),
            };
        }));

        var request = new ServiceRequest
        {
            Client = new FetchlyClient(http),
            BaseUrl = "https://shop.example/",
            Route = "orders/{id}",
        };
        request.PathParams["id"] = "42";
        using var order = await request.ExecuteAsync<Order>();

        asked.HasPath("/orders/42", "address that was asked");
        order.Data!.Status.IsEqualTo("paid");
    }
    // guide:end
}
