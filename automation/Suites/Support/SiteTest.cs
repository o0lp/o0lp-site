using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework.Interfaces;
using Softly.Automation.NUnit;
using Softly.Logging;

namespace O0lpSites.Suites.Support;

/// <summary>The base of every test: HTTP requests with Fetchly, and a record of what the test covered.</summary>
public abstract class SiteTest : SoftlyTest
{
    protected static HttpClient Http { get; } = Site.CreateClient();

    private static readonly FetchlyClient Client = new(Http);

    // A line for each check that passed is enough. Failures always come with their details.
    protected override AssertionOptions AssertionLogOptions => new() { LogDetailedPassingAssertions = false };

    protected Evidence Evidence { get; } = new();

    /// <summary>Whether this test failed so far. Softly reports its failures after this class's own clean-up, so ask it too.</summary>
    protected bool Failed => Logging.FailCount > 0 || TestContext.CurrentContext.Result.Outcome.Status == TestStatus.Failed;

    [TearDown]
    public void SaveEvidence() => Evidence.Save(TestContext.CurrentContext.Test.FullName);

    /// <summary>Asks a site for a path and checks the status. Redirects are not followed.</summary>
    protected async Task<Reply> RequestAsync(Site site, string path, HttpStatusCode expect = HttpStatusCode.OK, HttpMethod? method = null)
    {
        var request = new ServiceRequest { Route = site.Address + path, Method = method ?? HttpMethod.Get };
        using var response = await request.ExecuteAsync(Client);
        var headers = response.Headers.Concat(response.RawResponse.Message.Content.Headers)
            .ToDictionary(header => header.Key, header => string.Join(", ", header.Value), StringComparer.OrdinalIgnoreCase);
        response.HttpStatusCode.IsEqualTo(expect, $"status of {request.Method} {site.Host}{path}");
        if (response.HttpStatusCode == expect)
        {
            Evidence.Add("reply", $"{site.Folder}{path}");
        }

        return new(response.HttpStatusCode, response.Content, response.ReadBytes(), headers);
    }

    /// <summary>What a site answered.</summary>
    protected sealed record Reply(HttpStatusCode Status, string Body, byte[] Bytes, IReadOnlyDictionary<string, string> Headers)
    {
        public string Header(string name) => Headers.GetValueOrDefault(name) ?? "";

        /// <summary>The content type without its encoding.</summary>
        public string Type => Header("Content-Type").Split(';')[0];
    }
}
