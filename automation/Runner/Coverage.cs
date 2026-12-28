using System.Text;
using System.Text.Json;
using O0lpSites.Suites.Support;
using Softly.Automation.Execution;

namespace O0lpSites.Runner;

/// <summary>One thing that the sites have, and whether a passing test covers it.</summary>
internal sealed record CoverageItem(string Kind, string What, bool Covered);

/// <summary>Compares what the sites have with what the passing tests really did.</summary>
internal static class Coverage
{
    /// <summary>Reads the evidence of the tests that passed. Without a passing result, a test proves nothing.</summary>
    public static HashSet<string> Facts(string evidenceDirectory, IEnumerable<TestCaseResult> results)
    {
        // Several cases can share an identity. All of them have to pass.
        var passed = results.Where(result => result.Id is not null).GroupBy(result => result.Id!)
            .Where(group => group.All(result => result.Outcome is TestOutcome.Passed or TestOutcome.Flaky)).Select(group => group.Key).ToHashSet();
        var facts = new HashSet<string>();
        foreach (var file in Directory.EnumerateFiles(evidenceDirectory, "*.json"))
        {
            using var evidence = JsonDocument.Parse(File.ReadAllText(file));
            if (passed.Contains(evidence.RootElement.GetProperty("test").GetString()!))
            {
                facts.UnionWith(evidence.RootElement.GetProperty("facts").EnumerateArray().Select(fact => fact.GetString()!));
            }
        }

        return facts;
    }

    /// <summary>Smoke covers every site and page. Regression also covers every address and every control.</summary>
    public static async Task<List<CoverageItem>> MeasureAsync(bool everything, HashSet<string> facts, HttpClient client)
    {
        var items = new List<CoverageItem>();
        foreach (var site in Site.WithPages)
        {
            var pages = await site.PagesAsync(client);
            items.AddRange(pages.Append("/404").Select(path => new CoverageItem("Pages", site.Folder + path, facts.Contains($"page {site.Folder}{path}"))));
            var addresses = everything ? pages.Concat(["/robots.txt", "/sitemap.xml", "/social.png", "/icon.svg", "/icon-192.png", "/shared/site.js", "/shared/ready.js"]) : ["/"];
            items.AddRange(addresses.Select(path => new CoverageItem("Addresses", site.Folder + path, facts.Contains($"reply {site.Folder}{path}"))));
        }

        if (everything)
        {
            items.AddRange(Site.All.Except(Site.WithPages).Select(site => new CoverageItem("Addresses", $"{site.Folder}/", facts.Contains($"reply {site.Folder}/"))));
            // A test reads the controls from each page. The pages above prove that it ran.
            items.AddRange(facts.Where(fact => fact.StartsWith("needs ", StringComparison.Ordinal)).Select(fact => fact["needs ".Length..]).Order(StringComparer.Ordinal)
                .Select(control => new CoverageItem("Controls", control, facts.Contains($"control {control}"))));
        }

        return items;
    }

    /// <summary>A table with a line for each kind, and below it whatever is missing.</summary>
    public static string ToMarkdown(IReadOnlyList<CoverageItem> items)
    {
        var text = new StringBuilder("## Coverage\n\n| | Covered | Of | |\n|---|--:|--:|--:|\n");
        foreach (var kind in items.GroupBy(item => item.Kind))
        {
            var (covered, all) = (kind.Count(item => item.Covered), kind.Count());
            // Rounding down keeps 99.9% from looking like 100%.
            text.Append($"| {kind.Key} | {covered} | {all} | {Math.Floor(1000m * covered / all) / 10}% |\n");
        }

        foreach (var kind in items.Where(item => !item.Covered).GroupBy(item => item.Kind))
        {
            text.Append($"\n### {kind.Key} without a passing test\n\n").AppendJoin('\n', kind.Select(item => $"- `{item.What}`")).Append('\n');
        }

        return text.ToString();
    }
}
