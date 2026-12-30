using NUnit.Framework;
using Softly.Extensions;
using Softly.Logging;
using Softly.NUnit;

// guide:share-defaults
public abstract class ShopTests : SoftlyNUnitTest
{
    protected override AssertionOptions AssertionLogOptions => new()
    {
        IgnoreCase = true,
        LogPassingAssertions = false,
        MaxDetailLength = 2000,
    };

    [SetUp]
    public void OpenShop() => Logging.Info("The shop is open.");
}

[Parallelizable(ParallelScope.All)]
public sealed class CheckoutTests : ShopTests
{
    [Test]
    public void ShowsTheName() => "TEA".IsEqualTo("tea", "name on the label");

    [Test]
    public void ShowsTheCode() => "Tea-01".IsEqualTo("Tea-01", ignoreCase: false, "code on the label");
}
// guide:end

// guide:require-scope
[SetUpFixture]
public sealed class BeforeAllTests
{
    [OneTimeSetUp]
    public void RefuseChecksThatNothingCollects() => TestLogs.RequireScope = true;
}
// guide:end
