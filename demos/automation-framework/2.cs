using Softly.Automation.NUnit;
using Softly.Extensions;

public class TicketTests : SoftlyTest
{
    [Test]
    public async Task PricesFollowTheRules()
    {
        await using var shop = await TicketShop.OpenAsync(fixedVersion: true);

        (await shop.Price(age: 13)).IsEqualTo("$20.00");
        (await shop.Price(tickets: 10)).IsEqualTo("$180.00");
        (await shop.Price(tickets: 0)).ContainsText("1 to 50");
        (await shop.Price(code: "welcome")).IsEqualTo("$15.00");
    }
}
