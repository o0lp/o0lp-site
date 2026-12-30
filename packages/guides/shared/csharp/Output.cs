using System.Text.RegularExpressions;
using NUnit.Framework;
using Softly.Exceptions;
using Softly.Logging;

/// <summary>Compares what a test prints with the text that the guide shows. UPDATE_OUTPUT=1 writes that text instead.</summary>
public static class Output
{
    /// <summary>Runs an example whose checks fail on purpose, as SoftlyNUnitTest would, and compares the report.</summary>
    public static async Task OfFailingTestAsync(string name, Func<Task> test)
    {
        string? report = null;
        using (var scope = TestLogs.BeginScope())
        {
            try
            {
                await test();
            }
            catch (SoftlyException)
            {
                // A check that stops the test. Its failure is in the log, as the others are.
            }

            if (scope.Log.FailCount > 0)
            {
                report = Failures(scope.Log);
            }
        }

        Assert.That(report, NUnit.Framework.Is.Not.Null, $"The example for {name} should fail.");
        Is(name, report!);
    }

    /// <summary>The title and the failures of the bug report. The guides leave out its steps and environment, which are the same in each.</summary>
    public static string Failures(BaseLog log)
    {
        var report = BugReport.Create(log, new BugReportInfo { TestName = $"Shop.Tests.{TestContext.CurrentContext.Test.ClassName}.Example" }).ReplaceLineEndings("\n");
        report = Regex.Replace(report, @"\n- \*\*Test:\*\*.*?(?=\n## )", "\n", RegexOptions.Singleline);
        report = Regex.Replace(report, @"\n## (Steps to reproduce|Environment)\n.*?(?=\n## |\z)", "", RegexOptions.Singleline);
        return Regex.Replace(report, @"\n{3,}", "\n\n");
    }

    public static Task OfFailingTestAsync(string name, Action test) => OfFailingTestAsync(name, () =>
    {
        test();
        return Task.CompletedTask;
    });

    public static void Is(string name, string text)
    {
        var folder = Environment.GetEnvironmentVariable("OUTPUT_DIRECTORY")!;
        var file = Path.Combine(folder, $"{name}.txt");
        var steady = Steady(text);
        if (Environment.GetEnvironmentVariable("UPDATE_OUTPUT") == "1")
        {
            File.WriteAllText(file, steady + "\n");
            return;
        }

        Assert.That(steady, NUnit.Framework.Is.EqualTo(File.ReadAllText(file).ReplaceLineEndings("\n").TrimEnd()), $"{file} is out of date. Run: npm run examples -- --update");
    }

    // What differs on each computer and in each run: folders, the sandbox, times, dates and the number of attempts.
    private static string Steady(string text)
    {
        text = text.ReplaceLineEndings("\n").Replace(Practice.Site, "https://testersplayground.com/").Replace(Practice.Sandbox, "test-1f0c");
        // Of the headers in an answer, only those of the site itself. The network in front of it adds more, and the guide says that they are left out.
        text = Regex.Replace(text, @"^< (?!(?:Date|Cache-Control|X-Sandbox-Id|Content-Type|Content-Length):)[\w-]+: .*\n", "", RegexOptions.Multiline | RegexOptions.IgnoreCase);
        text = Regex.Replace(text, @"Location: \S*?([\w.]+\.cs)", "Location: /tests/$1");
        text = Regex.Replace(text, @"Checked at \S*?([\w.]+\.cs):(\d+)\S*\.", "Checked at `tests/$1:$2`.");
        text = Regex.Replace(text, @"in \d+ ms", "in 12 ms");
        text = Regex.Replace(text, "(< Date: ).+", "$1Wed, 30 Dec 2026 09:00:00 GMT");
        text = Regex.Replace(text, @"after \d+ attempt\(s\) in [\d:.]+", "after 3 attempt(s) in 00:00:00.2012313");
        text = Regex.Replace(text, @"attempts: \d+", "attempts: 3");
        return text.TrimEnd();
    }
}
