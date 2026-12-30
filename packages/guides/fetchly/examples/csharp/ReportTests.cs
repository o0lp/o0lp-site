using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class ReportTests : SoftlyNUnitTest
{
    // guide:report-failure
    [Test]
    public async Task ShowsTheExchangeOfAFailure()
    {
        using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "products/1" }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithBearerToken("my-secret-token")
            .ExecuteAsync();

        response.HttpStatusCode.IsOk();
        response.Content.ContainsText("Canvas Backpack");

        if (Logging.FailCount > 0)
        {
            TestContext.Out.WriteLine(response.ToDiagnosticString(includeBodies: true));
        }
    }
    // guide:end

    [Test]
    public async Task ShowsTheReport()
    {
        using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "products/999" }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithBearerToken("my-secret-token")
            .ExecuteAsync();
        Output.Is("report-failure", response.ToDiagnosticString(includeBodies: true));
        Output.Is("ensure-success", Assert.Throws<HttpRequestException>(() => response.EnsureSuccess())!.Message);
    }
}
