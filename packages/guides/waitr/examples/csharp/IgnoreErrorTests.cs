using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.NUnit;
using Waitr;

public sealed class IgnoreErrorTests : SoftlyNUnitTest
{
    // guide:ignore-errors
    [Test]
    public async Task WaitsForTheServiceToStart()
    {
        var waiter = new Waiter(TimeSpan.FromSeconds(30), TimeSpan.FromMilliseconds(200))
        {
            Description = "the payment service to start",
            IgnoreException = error => error is HttpRequestException,
        };

        await waiter.UntilAsync(async token =>
        {
            using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "flaky/payment" }
                .WithHeader("X-Sandbox-Id", Practice.Sandbox)
                .WithQuery("failures", "2")
                .ExecuteAsync(token);
            response.EnsureSuccess();
            return true;
        });
    }
    // guide:end

    [Test]
    public async Task KeepsTheLastError()
    {
        var waiter = new Waiter(TimeSpan.FromMilliseconds(300), TimeSpan.FromMilliseconds(100)) { IgnoreException = error => error is HttpRequestException };
        var timeout = await Assert.ThrowsAsync<TimeoutException>(() => waiter.UntilAsync(() => throw new HttpRequestException("refused")));
        Assert.That(timeout!.InnerException, Is.InstanceOf<HttpRequestException>());
    }
}
