namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The main site, the coming-soon page and the sites of the desktop apps.</summary>
[Category("Ui")]
public sealed class OtherSiteTests : BrowserTest
{
    [Test]
    public async Task The_main_site_lists_every_project()
    {
        using var projects = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(Site.Repository, "sites", "home", "projects.json")));
        await OpenAsync(Site.Named("home"));
        foreach (var project in projects.RootElement.EnumerateArray())
        {
            var id = project.GetProperty("id").GetString()!;
            await Expect(Get($"project-{id}").GetByRole(AriaRole.Heading)).ToHaveTextAsync(project.GetProperty("name").GetString()!);
        }

        // A site that no tile mentions can't be found by visitors.
        var known = projects.RootElement.EnumerateArray().Select(project => project.GetProperty("id").GetString()!).ToList();
        Site.WithPages.Select(site => site.Folder).Except([.. known, "home"]).IsEmpty("sites without a tile");
    }

    [TestCase("testing")]
    [TestCase("apps")]
    [TestCase("games")]
    public async Task The_main_menu_jumps_to_a_part_of_the_page(string part)
    {
        await OpenAsync(Site.Named("home"));
        await Get($"nav-{part}").ClickAsync();
        await Expect(Get(part)).ToBeInViewportAsync();
    }

    [Test]
    public async Task The_app_screenshot_follows_the_theme()
    {
        await OpenAsync(Site.Named("fetchly-studio"));
        var colors = new HashSet<string>();
        foreach (var theme in new[] { "graphite", "cobalt", "petrol" })
        {
            await Get($"theme-{theme}").CheckAsync();
            await Expect(Page.Locator("html")).ToHaveAttributeAsync("data-theme", theme);
            await Page.WaitForFunctionAsync("theme => { const image = document.querySelector('[data-testid=app-screenshot]'); return image.complete && image.naturalWidth > 0 && image.currentSrc.includes(theme); }", theme);
            colors.Add(await Page.EvaluateAsync<string>("getComputedStyle(document.body).backgroundColor"));
        }

        colors.HasCount(3, "different backgrounds");
    }

    [Test]
    public async Task The_estimator_and_its_pictures_follow_the_theme()
    {
        await OpenAsync(Site.Named("bidcarver"));
        var colors = new HashSet<string>();
        foreach (var theme in new[] { "graphite", "daylight", "spruce", "blueprint" })
        {
            await Get($"theme-{theme}").CheckAsync();
            await Expect(Page.Locator("html")).ToHaveAttributeAsync("data-theme", theme);
            await Get("building-shot").ScrollIntoViewIfNeededAsync();
            await Page.WaitForFunctionAsync("theme => { const image = document.querySelector('[data-testid=building-shot]'); return image.complete && image.naturalWidth > 0 && image.currentSrc.includes(`/${theme}/`); }", theme);
            colors.Add(await Page.EvaluateAsync<string>("getComputedStyle(document.body).backgroundColor"));
        }

        colors.HasCount(4, "different backgrounds");
    }

    [TestCase("faq-dotnet")]
    [TestCase("faq-postman")]
    [TestCase("faq-send")]
    public async Task A_question_about_the_app_opens_and_closes(string question)
    {
        await OpenAsync(Site.Named("fetchly-studio"));
        var answer = Get(question).Locator("p");
        await Expect(answer).ToBeHiddenAsync();
        await Get($"{question}-question").ClickAsync();
        await Expect(answer).ToBeVisibleAsync();
        await Get($"{question}-question").ClickAsync();
        await Expect(answer).ToBeHiddenAsync();
    }

    [TestCase("bidcarver", "ask-when")]
    [TestCase("bidcarver", "ask-now")]
    [TestCase("bidcarver", "ask-later")]
    [TestCase("bidcarver", "ask-company")]
    [TestCase("fetchly-studio", "ask-when")]
    [TestCase("fetchly-studio", "ask-now")]
    [TestCase("fetchly-studio", "ask-later")]
    [TestCase("fetchly-studio", "ask-company")]
    public async Task A_question_about_pro_opens_and_closes(string site, string question)
    {
        await OpenAsync(Site.Named(site), "/pricing");
        var answer = Get(question).Locator("p");
        await Expect(answer).ToBeHiddenAsync();
        await Get($"{question}-question").ClickAsync();
        await Expect(answer).ToBeVisibleAsync();
        await Get($"{question}-question").ClickAsync();
        await Expect(answer).ToBeHiddenAsync();
    }

    [Test]
    public async Task Without_a_trailer_the_page_says_that_one_is_coming()
    {
        await TrailersAsync("");
        await OpenAsync(Site.Named("soon"));
        await Expect(Get("no-trailer")).ToBeVisibleAsync();
        await Expect(Get("play-trailer-button")).ToBeHiddenAsync();
        await Expect(Get("more-trailers")).ToBeHiddenAsync();
    }

    [Test]
    public async Task A_trailer_plays_only_after_a_click()
    {
        await TrailersAsync("{ id: 'newest-id', title: 'Newest' }, { id: 'older-id', title: 'Older' }");
        await Page.RouteAsync("https://www.youtube-nocookie.com/**", route => route.FulfillAsync(new() { ContentType = "text/html", Body = "" }));
        await OpenAsync(Site.Named("soon"));
        OutsideRequests.IsEmpty("requests to YouTube before the click");
        await Get("play-trailer-button").ClickAsync();
        await Expect(Get("screen").Locator("iframe")).ToHaveAttributeAsync("title", "Newest");
        await Get("trailer-older-id").ClickAsync();
        await Expect(Get("screen").Locator("iframe")).ToHaveAttributeAsync("title", "Older");
        await Expect(Get("screen").Locator("iframe")).ToHaveAttributeAsync("src", new Regex("^https://www\\.youtube-nocookie\\.com/embed/older-id"));
    }

    private Task TrailersAsync(string trailers) =>
        Page.RouteAsync("**/trailers.js", route => route.FulfillAsync(new() { ContentType = "text/javascript", Body = $"export const trailers = [{trailers}];" }));
}
