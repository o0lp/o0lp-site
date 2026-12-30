using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly;
using Softly.Extensions;
using Softly.NUnit;

public sealed class TimeTests : SoftlyNUnitTest
{
    // guide:limit-time
    [Test]
    public async Task GivesUpOnASlowPage()
    {
        var request = new ServiceRequest { BaseUrl = Practice.Api, Route = "delay/3000" }
            .WithTimeout(TimeSpan.FromMilliseconds(300));

        var error = await Assertions.ThrowsAsync<TaskCanceledException>(
            async () => { using var response = await request.ExecuteAsync(); },
            "a page that takes too long");

        ((object?)error?.InnerException).IsInstanceOf<TimeoutException>("the reason");
    }
    // guide:end

    // guide:check-time
    [Test]
    public async Task AnswersWithinTwoSeconds()
    {
        using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "products/1" }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .ExecuteAsync();

        response.HttpStatusCode.IsOk();
        response.ExecutionTime.IsLessThan(TimeSpan.FromSeconds(2), "time for a product");
    }
    // guide:end
}
