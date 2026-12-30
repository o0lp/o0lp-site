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
    public async Task ShowsTheNewMessage()
    {
        using var playwright = await Playwright.CreateAsync();
        await using var browser = await playwright.Chromium.LaunchAsync(new() { ExecutablePath = Environment.GetEnvironmentVariable("CHROMIUM_PATH") });
        var page = await browser.NewPageAsync();
        await page.GotoAsync($"{Practice.Site}practice/dynamic-loading");
        await page.Locator("html[data-ready]").WaitForAsync(); // The buttons work now.

        // Each button shows a spinner for two seconds.
        await page.GetByTestId("show-hidden").ClickAsync();
        await page.GetByTestId("add-new").ClickAsync();

        // Playwright waits for one element by itself. This waits until every spinner on the page is gone.
        await PlaywrightWait.ForAllAsync(page.Locator(".spinner"), WaitForSelectorState.Hidden, TimeSpan.FromSeconds(10));

        (await page.GetByTestId("new-message").TextContentAsync()).ContainsText("just added");
    }
    // guide:end
}
