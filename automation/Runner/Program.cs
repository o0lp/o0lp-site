using O0lpSites.Runner;
using O0lpSites.Suites.Support;
using Softly.Automation.Execution;

// Runs one of the suites, and fails when a test fails or something on the sites has no test.
if (args is not [var suite] || suite is not ("smoke" or "regression" or "live"))
{
    Console.Error.WriteLine("Usage: dotnet run --project Runner -- smoke|regression|live");
    return 2;
}

// The live suite watches sites that are already published. It is small on purpose, so it doesn't measure coverage.
var watching = suite == "live";
if (watching && !Site.Live)
{
    Console.Error.WriteLine("The live suite needs LIVE=true.");
    return 2;
}

var results = Path.GetFullPath(Environment.GetEnvironmentVariable("RESULTS_DIRECTORY") is { Length: > 0 } folder ? folder : Path.Combine("results", suite));
var evidence = Path.Combine(results, "evidence");
if (Directory.Exists(evidence))
{
    // Evidence from an earlier run would count for tests that didn't run this time.
    Directory.Delete(evidence, recursive: true);
}

Directory.CreateDirectory(evidence);

using var client = Site.CreateClient();
try
{
    // When a published site is down, the live suite still has to say how the others are.
    if (!watching)
    {
        await Site.Named("home").PagesAsync(client);
    }
}
catch (Exception problem) when (problem is HttpRequestException or TaskCanceledException)
{
    Console.Error.WriteLine($"{Site.Named("home").Address} doesn't answer: {problem.Message} Start the sites with npm run dev.");
    return 2;
}

// Both projects build into bin/<configuration>/<framework>.
var output = new DirectoryInfo(Path.TrimEndingDirectorySeparator(AppContext.BaseDirectory));
var suites = Path.Combine(output.Parent!.Parent!.Parent!.Parent!.FullName, "Suites", "bin", output.Parent.Name, output.Name, "O0lpSites.Suites.dll");

Console.WriteLine($"Running {suite} against {(Site.Live ? "the live sites" : "the sites on this computer")}");
var cases = (await DotNetTestRunner.RunAsync(new DotNetTestRequest(suites, results)
{
    // The workflow repeats the live suite itself, with a pause, so that a short hiccup alarms nobody.
    Retries = watching ? 0 : 1,
    Timeout = TimeSpan.FromMinutes(15),
    Select = name => suite == "regression"
        ? !name.StartsWith("O0lpSites.Suites.Live.", StringComparison.Ordinal)
        : name.StartsWith(watching ? "O0lpSites.Suites.Live." : "O0lpSites.Suites.Smoke.", StringComparison.Ordinal),
    Environment = new Dictionary<string, string?> { ["EVIDENCE_DIRECTORY"] = evidence },
})).ToList();

// A gap is a failure like any other, so it shows in the report and in the exit code.
var items = watching ? [] : await Coverage.MeasureAsync(suite == "regression", Coverage.Facts(evidence, cases), client);
cases.AddRange(items.Where(item => !item.Covered).Select(item => new TestCaseResult("Coverage", $"{item.Kind}: {item.What}", TestOutcome.Failed) { Message = "No passing test covers this." }));

var report = new TestReport($"o0lp sites {suite}", cases);
ReportWriter.Write(report, results);
Console.WriteLine(ReportWriter.ToMarkdown(report));
if (!watching)
{
    var coverage = Coverage.ToMarkdown(items);
    await File.WriteAllTextAsync(Path.Combine(results, "coverage.md"), coverage);
    Console.WriteLine(coverage);
}

Console.WriteLine($"Reports: {results}");
return report.ExitCode;
