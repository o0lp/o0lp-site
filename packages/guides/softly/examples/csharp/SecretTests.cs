using Softly.Exceptions;
using System.Text.RegularExpressions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.Logging;
using Softly.NUnit;

// guide:hide-secrets
public abstract partial class CustomerTests : SoftlyNUnitTest
{
    protected override AssertionOptions AssertionLogOptions => new() { Redact = HideCustomerNumbers };

    // Customer numbers look like C-123456. They are personal, so no report may show one.
    protected static string HideCustomerNumbers(string text) => CustomerNumber().Replace(text, "C-***");

    [GeneratedRegex(@"C-\d{6}")]
    private static partial Regex CustomerNumber();
}
// guide:end

public sealed class SecretTests : CustomerTests
{
    // guide:use-hidden-secrets
    [Test]
    public void GreetsTheCustomer()
    {
        var page = "Welcome back, C-123456";

        page.StartsWithText("Welcome", "greeting");
    }
    // guide:end

    [Test]
    public void ShowsTheReport()
    {
        using var scope = TestLogs.BeginScope(assertionOptions: AssertionLogOptions);
        "Welcome back, C-123456".StartsWithText("Hello", "greeting");
        """{ "user": "ann", "password": "hunter2" }""".ContainsText("\"user\": \"bob\"", "login that was sent");
        Output.Is("hide-secrets", Assert.Throws<SoftlyException>(scope.Log.ThrowIfFailed)!.Message);
    }
}
