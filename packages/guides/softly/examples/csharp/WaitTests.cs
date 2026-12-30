using System.Net.Http.Json;
using NUnit.Framework;
using Softly;
using Softly.Extensions;
using Softly.NUnit;

public sealed class WaitTests : SoftlyNUnitTest
{
    private static readonly HttpClient Client = new()
    {
        BaseAddress = new Uri(Practice.Api),
        DefaultRequestHeaders = { { "X-Sandbox-Id", Practice.Sandbox } },
    };

    // guide:wait-for-change
    public sealed record Job(string Id, string Status);

    [Test]
    public async Task FinishesTheReport()
    {
        using var started = await Client.PostAsJsonAsync("jobs", new { durationMs = 1000 });
        var job = await started.Content.ReadFromJsonAsync<Job>();

        await Assertions.EventuallyAsync(
            async () => (await Client.GetFromJsonAsync<Job>($"jobs/{job!.Id}"))?.Status == "succeeded",
            timeout: TimeSpan.FromSeconds(10),
            message: "the report is finished",
            pollInterval: TimeSpan.FromMilliseconds(200));
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("wait-for-change", () =>
        Assertions.EventuallyAsync(() => false, TimeSpan.FromMilliseconds(200), "the report is finished", TimeSpan.FromMilliseconds(100)));
}
