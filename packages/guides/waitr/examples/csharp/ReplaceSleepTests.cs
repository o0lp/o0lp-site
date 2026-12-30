using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;
using Waitr;

public sealed class ReplaceSleepTests : SoftlyNUnitTest
{
    // guide:background-job
    private sealed class Export
    {
        public bool IsDone { get; private set; }

        public void Start() => _ = Task.Run(async () =>
        {
            await Task.Delay(200);
            IsDone = true;
        });
    }
    // guide:end

    // guide:replace-sleep
    [Test]
    public async Task FinishesTheExport()
    {
        var export = new Export();
        export.Start();

        await Wait.UntilAsync(
            () => export.IsDone,
            timeout: TimeSpan.FromSeconds(10),
            interval: TimeSpan.FromMilliseconds(50));
    }
    // guide:end

    // guide:wait-for-api
    public sealed record Job(string Id, string Status, string? Result);

    [Test]
    public async Task FinishesTheReport()
    {
        using var started = await new ServiceRequest { BaseUrl = Practice.Api, Route = "jobs", Method = HttpMethod.Post }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithJsonBody(new { durationMs = 1000 })
            .ExecuteAsync<Job>();
        started.Response.EnsureSuccess();
        var id = started.Data!.Id;

        var waiter = new Waiter(TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(200))
        {
            Description = $"report {id} to finish",
        };
        var job = await waiter.UntilValueAsync(
            async token =>
            {
                using var read = await new ServiceRequest { BaseUrl = Practice.Api, Route = "jobs/{id}" }
                    .WithHeader("X-Sandbox-Id", Practice.Sandbox)
                    .WithPathParam("id", id)
                    .ExecuteAsync<Job>(token);
                read.Response.EnsureSuccess();
                return read.Data!;
            },
            job => job.Status == "succeeded");

        job.Result.IsEqualTo("Report ready");
    }
    // guide:end
}
