namespace O0lpSites.Suites.Smoke;

/// <summary>The few things that visitors come for.</summary>
[Category("Smoke")]
public sealed class Journeys : BrowserTest
{
    [TestCase("softly")]
    [TestCase("fetchly")]
    [TestCase("waitr")]
    [TestCase("fetchly-studio")]
    [TestCase("tdee-calculator")]
    [TestCase("construction-estimator")]
    [TestCase("game-starter-kit")]
    [TestCase("soon")]
    public async Task A_visitor_finds_a_project_from_the_main_site(string folder)
    {
        await OpenAsync(Site.Named("home"));
        var target = await Get($"project-{folder}-link").GetAttributeAsync("href");
        target.IsEqualTo($"https://{Site.Named(folder).Host}/", "address of the tile");
        await Page.GotoAsync(Site.Localize(target!)!);
        await ReadyAsync();
        await Expect(Get("hero").Or(Get("calculator")).First).ToBeVisibleAsync();
    }

    [Test]
    public async Task A_visitor_gets_a_calorie_estimate()
    {
        await OpenAsync(Site.Named("tdee-calculator"));
        await Get("age").FillAsync("30");
        await Get("weight").FillAsync("75");
        await Get("height-cm").FillAsync("175");
        await Get("sex-female").CheckAsync();
        await Get("activity").SelectOptionAsync("moderate");
        await Get("eligibility").CheckAsync();
        await Get("calculate").ClickAsync();
        await ShowsAsync("result-tag", "Your estimate");
        await ShowsAsync("maintenance-value", "2,376");
    }

    [TestCase("softly", "Getting started with soft assertions in C#")]
    [TestCase("fetchly", "Getting started with API tests in C#")]
    [TestCase("waitr", "Getting started: wait for a condition in C#")]
    public async Task A_developer_goes_from_the_start_page_to_a_guide(string package, string title)
    {
        await OpenAsync(Site.Named(package));
        await Get("docs-link").ClickAsync();
        await Get("guide-getting-started").ClickAsync();
        await ReadyAsync();
        await ShowsAsync("page-title", title);
        await Expect(Get("nav-getting-started")).ToHaveAttributeAsync("aria-current", "page");
        await Expect(Page.Locator("pre").First).ToContainTextAsync("dotnet");
    }
}
