using Deque.AxeCore.Commons;
using Deque.AxeCore.Playwright;

namespace O0lpSites.Suites.Regression.Ui;

/// <summary>Every page fits its screen, works from the keyboard and passes the automatic accessibility checks.</summary>
[Category("Ui")]
public sealed class PageQualityTests : BrowserTest
{
    [Test]
    public async Task Pages_fit_every_screen([ValueSource(typeof(Site), nameof(Site.WithPages))] Site site, [Values(320, 768, 1440)] int width)
    {
        await Page.SetViewportSizeAsync(width, 800);
        foreach (var path in await site.PagesAsync(Http))
        {
            await OpenAsync(site, path);
            var tooWide = await Page.EvaluateAsync<int>("document.documentElement.scrollWidth - innerWidth");
            Math.Max(tooWide, 0).IsEqualTo(0, $"pixels that {path} is too wide at {width}");
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Pages_are_accessible(Site site)
    {
        foreach (var path in await site.PagesAsync(Http))
        {
            await OpenAsync(site, path);
            var result = await Page.RunAxe(new AxeRunOptions());
            result.Violations.Select(violation => $"{violation.Id}: {violation.Nodes[0].Html}").IsEmpty($"accessibility problems on {path}");
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task The_first_Tab_offers_to_skip_the_menu(Site site)
    {
        await OpenAsync(site);
        await Page.Keyboard.PressAsync("Tab");
        await Expect(Get("skip-link")).ToBeFocusedAsync();
        await Expect(Get("skip-link")).ToBeInViewportAsync();
        await Page.Keyboard.PressAsync("Enter");
        await Expect(Page).ToHaveURLAsync($"{site.Address}/#main");
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task The_support_links_go_to_the_right_people(Site site)
    {
        await OpenAsync(site);
        await Expect(Get("github-sponsors")).ToHaveAttributeAsync("href", "https://github.com/sponsors/o0lp");
        await Expect(Get("buy-me-a-coffee")).ToHaveAttributeAsync("href", "https://buymeacoffee.com/greggismonb");
    }
}
