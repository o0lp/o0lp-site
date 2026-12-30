using NUnit.Framework;
using Softly.Extensions;
using Softly.Logging;
using Softly.NUnit;

// guide:keep-evidence
public abstract class EvidenceTests : SoftlyNUnitTest
{
    /// <summary>What the test saw last. Set it before you check it.</summary>
    protected string LastBody { get; set; } = "";

    protected override AssertionOptions AssertionLogOptions => new() { OnFailure = SaveBody };

    private void SaveBody(AssertionFailure failure)
    {
        var file = Path.Combine(TestContext.CurrentContext.WorkDirectory, $"body-{Guid.NewGuid():N}.txt");
        File.WriteAllText(file, LastBody);
        failure.Log.AddResultFilePath(file);
    }
}
// guide:end

public sealed class OrderPageTests : EvidenceTests
{
    // guide:use-evidence
    [Test]
    public void ShowsTheTotal()
    {
        LastBody = "<h1>Order 42</h1><p>Total: 10 EUR</p>";

        LastBody.ContainsText("Total: 10 EUR", "order page");
    }
    // guide:end

    [Test]
    public void SavesTheBodyOfAFailure()
    {
        LastBody = "nothing";
        using var scope = TestLogs.BeginScope(assertionOptions: AssertionLogOptions);
        LastBody.ContainsText("Total", "order page");
        var file = scope.Log.GetResultFilePaths().Single();
        Assert.That(File.ReadAllText(file), Is.EqualTo("nothing"));
    }
}
