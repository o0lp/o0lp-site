using NUnit.Framework;
using Softly.NUnit;
using Waitr;

public sealed class CancelTests : SoftlyNUnitTest
{
    // guide:cancel
    [Test, CancelAfter(20_000)]
    public async Task StopsWithTheTest(CancellationToken cancellationToken)
    {
        var started = DateTime.UtcNow;

        await Wait.UntilAsync(
            () => DateTime.UtcNow - started > TimeSpan.FromMilliseconds(300),
            timeout: TimeSpan.FromMinutes(1),
            interval: TimeSpan.FromMilliseconds(100),
            cancellationToken);
    }
    // guide:end

    [Test]
    public void ACancelIsNotATimeout()
    {
        using var stop = new CancellationTokenSource(100);
        Assert.That(async () => await Wait.UntilAsync(() => false, TimeSpan.FromMinutes(1), TimeSpan.FromMilliseconds(20), stop.Token),
            Throws.InstanceOf<OperationCanceledException>());
    }
}
