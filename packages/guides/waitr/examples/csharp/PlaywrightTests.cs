using Microsoft.Playwright;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;
using Waitr;
using Waitr.Playwright;

[Category("Browser")]
public sealed class PlaywrightTests : SoftlyNUnitTest
{
    // guide:playwright
    [Test]
    public async Task ShowsTheOrder()
    {
        using var playwright = await Playwright.CreateAsync();
        await using var browser = await playwright.Chromium.LaunchAsync(new() { ExecutablePath = Environment.GetEnvironmentVariable("CHROMIUM_PATH") });
        var page = await browser.NewPageAsync();
        await page.GotoAsync($"{Shop.Url}page");

        // Playwright waits for one element by itself. This waits until every spinner on the page is gone.
        await PlaywrightWait.ForAllAsync(page.Locator(".spinner"), WaitForSelectorState.Hidden, TimeSpan.FromSeconds(10));

        (await page.Locator("#order").TextContentAsync()).ContainsText("Order 42");
    }
    // guide:end
}
