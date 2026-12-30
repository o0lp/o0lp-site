using System.Globalization;
using NUnit.Framework;
using Softly.NUnit;
using Waitr;

// guide:share-settings
public static class Waits
{
    // A slow computer can be given more time: WAIT_FACTOR=3 dotnet test
    private static readonly double Factor =
        double.Parse(Environment.GetEnvironmentVariable("WAIT_FACTOR") ?? "1", CultureInfo.InvariantCulture);

    /// <summary>For what the page or program does itself.</summary>
    public static Waiter Short(string description) => Create(5, 50, description);

    /// <summary>For work on a server, such as a report or an email.</summary>
    public static Waiter Long(string description) => Create(60, 500, description);

    private static Waiter Create(double seconds, double milliseconds, string description) =>
        new(TimeSpan.FromSeconds(seconds * Factor), TimeSpan.FromMilliseconds(milliseconds)) { Description = description };
}
// guide:end

public sealed class SettingsTests : SoftlyNUnitTest
{
    // guide:use-settings
    [Test]
    public async Task OpensTheMenu()
    {
        var opensAt = DateTime.UtcNow.AddMilliseconds(100);

        await Waits.Short("the menu to open").UntilAsync(() => DateTime.UtcNow > opensAt);
    }
    // guide:end
}
