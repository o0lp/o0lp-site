using Microsoft.Playwright;

/// <summary>The ticket calculator of the practice site, which has bugs on purpose, and a switch that turns them off.</summary>
public sealed class TicketShop : IAsyncDisposable
{
    private readonly IPlaywright playwright;
    private readonly IBrowser browser;
    private readonly IBrowserContext context;
    private readonly IPage page;
    private int pictures;

    private TicketShop(IPlaywright playwright, IBrowser browser, IBrowserContext context, IPage page) =>
        (this.playwright, this.browser, this.context, this.page) = (playwright, browser, context, page);

    public static async Task<TicketShop> OpenAsync(bool fixedVersion = false)
    {
        var playwright = await Playwright.CreateAsync();
        var browser = await playwright.Chromium.LaunchAsync(new()
        {
            ExecutablePath = Environment.GetEnvironmentVariable("DEMO_CHROMIUM"),
            Args = ["--proxy-server=" + Environment.GetEnvironmentVariable("HTTPS_PROXY")],
        });
        var context = await browser.NewContextAsync(new() { ViewportSize = new() { Width = 620, Height = 620 }, DeviceScaleFactor = 2 });
        var page = await context.NewPageAsync();
        await page.GotoAsync("https://practice-automation.o0lp.com/practice/bug-hunt");
        await page.Locator("html[data-ready=true]").WaitForAsync();
        await page.GetByTestId("ticket-calculator-section").EvaluateAsync("section => scrollTo(0, section.getBoundingClientRect().top + scrollY - 12)");
        if (fixedVersion) await page.GetByTestId("fixed").CheckAsync();
        var shop = new TicketShop(playwright, browser, context, page);
        await shop.KeepAsync();
        return shop;
    }

    /// <summary>The film shows these pictures of the page.</summary>
    private async Task KeepAsync()
    {
        if (Environment.GetEnvironmentVariable("DEMO_PICTURES") is { } folder)
            await page.ScreenshotAsync(new() { Path = Path.Combine(folder, $"{pictures++:000}.png") });
    }

    public async Task<string> Price(int age = 30, int tickets = 1, string code = "")
    {
        await page.GetByTestId("age").FillAsync($"{age}");
        await KeepAsync();
        await page.GetByTestId("count").FillAsync($"{tickets}");
        await KeepAsync();
        await page.GetByTestId("promo").FillAsync(code);
        await KeepAsync();
        await page.GetByTestId("calculate").ClickAsync();
        await KeepAsync();
        return await page.GetByTestId("total").InnerTextAsync();
    }

    public async ValueTask DisposeAsync()
    {
        await context.CloseAsync();
        await browser.CloseAsync();
        playwright.Dispose();
    }
}
