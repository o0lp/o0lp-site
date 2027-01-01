namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The sites of Softly, Fetchly and Waitr.</summary>
[Category("Ui")]
public sealed class PackageSiteTests : BrowserTest
{
    [TestCase("softly", "Softly.NUnit")]
    [TestCase("fetchly", "Fetchly")]
    [TestCase("waitr", "Waitr")]
    public async Task The_install_command_can_be_copied(string site, string package)
    {
        await OpenAsync(Site.Named(site));
        var copy = Get("copy-code").First;
        (await CopyAsync(async () =>
        {
            await copy.ClickAsync();
            await Expect(copy).ToHaveTextAsync("Copied");
        })).IsEqualTo($"dotnet add package {package}", "clipboard");
        await Expect(copy).ToHaveTextAsync("Copy");
    }

    [TestCase("softly", "Softly.NUnit")]
    [TestCase("fetchly", "Fetchly")]
    [TestCase("waitr", "Waitr")]
    public async Task Other_ways_to_install_name_the_released_version(string site, string package)
    {
        using var packages = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(Site.Repository, "packages", "packages.json")));
        var version = packages.RootElement.GetProperty(site).GetProperty("ref").GetString()!.TrimStart('v');
        await OpenAsync(Site.Named(site));
        await UnfoldAsync("other-ways", $"<PackageReference Include=\"{package}\" Version=\"{version}\" />");
    }

    [TestCase("softly", "check-api-response")]
    [TestCase("fetchly", "create-and-delete")]
    [TestCase("waitr", "replace-sleep")]
    public async Task The_dropdown_has_the_languages_of_the_package(string package, string guide)
    {
        using var packages = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(Site.Repository, "packages", "packages.json")));
        var settings = packages.RootElement.GetProperty(package);
        var languages = settings.GetProperty("languages").EnumerateArray().Select(language => language.GetString()!).ToList();
        await OpenAsync(Site.Named(package), $"/docs/{guide}");
        if (languages.Count == 1)
        {
            await Expect(Get("language-select")).ToHaveCountAsync(0);
            return;
        }

        foreach (var language in languages)
        {
            await Get("language-select").SelectOptionAsync(language);
            await Expect(Page.Locator($"main pre[data-language=\"{language}\"]").First).ToBeVisibleAsync();
        }
    }

    [TestCase("softly", "question-what", "A check that records its failure")]
    [TestCase("softly", "question-stop", "hard assertion")]
    [TestCase("softly", "question-versions", ".NET 8, 9, 10 and 11")]
    [TestCase("softly", "question-cost", "MIT license")]
    [TestCase("fetchly", "question-httpclient", "Fetchly uses it underneath")]
    [TestCase("fetchly", "question-assert", "Use the assertions of your test framework")]
    [TestCase("fetchly", "question-sync", "Prefer async in async tests.")]
    [TestCase("fetchly", "question-app", "a library for tests written in C#")]
    [TestCase("fetchly", "question-versions", ".NET 8, 9, 10 and 11 with no dependencies")]
    [TestCase("waitr", "question-sleep", "as soon as the condition is true")]
    [TestCase("waitr", "question-polly", "Use Polly when you need retries with backoff.")]
    [TestCase("waitr", "question-native", "Playwright waits for elements by itself")]
    [TestCase("waitr", "question-frameworks", ".NET Standard 2.0 and 2.1")]
    public async Task A_question_opens_and_closes(string site, string question, string answer)
    {
        await OpenAsync(Site.Named(site));
        await UnfoldAsync(question, answer);
    }

    [TestCase("softly")]
    [TestCase("fetchly")]
    [TestCase("waitr")]
    public async Task The_menu_reaches_every_guide(string package)
    {
        var site = Site.Named(package);
        await OpenAsync(site, "/docs");
        var pages = (await site.PagesAsync(Http)).Where(path => path != "/").ToList();
        var menu = await Get("docs-nav").GetByRole(AriaRole.Link).EvaluateAllAsync<string[]>("links => links.map((link) => link.pathname)");
        menu.HasSameItemsAs(pages, "guides in the menu");
        foreach (var path in pages)
        {
            await Get("docs-nav").Locator($"a[href='{path}']").ClickAsync();
            await Expect(Page).ToHaveURLAsync(site.Address + path);
            await Expect(Get("docs-nav").Locator("[aria-current=page]")).ToHaveAttributeAsync("href", path);
        }
    }

    [TestCase("softly", "# OrderTests.OrderIsComplete: order total (expected 10, but was 12) and 1 more")]
    [TestCase("fetchly", "# POST https://shop.test/orders: 500 Internal Server Error")]
    [TestCase("waitr", "# Timed out waiting for order 42 to ship")]
    public async Task The_home_page_shows_a_bug_report_and_leads_to_its_guide(string name, string title)
    {
        var site = Site.Named(name);
        await OpenAsync(site);
        await Expect(Get("bug-report-section").Locator("pre[data-output]")).ToContainTextAsync(title);
        await Get("bug-reports-link").ClickAsync();
        await Expect(Page).ToHaveURLAsync($"{site.Address}/docs/bug-reports");
    }

    [Test]
    public async Task The_masking_guide_warns_that_some_credentials_can_remain_visible()
    {
        var site = Site.Named("softly");
        await OpenAsync(site);
        await Get("masking-guide-link").ClickAsync();
        await Expect(Page).ToHaveURLAsync($"{site.Address}/docs/hide-secrets");
        await Expect(Page.Locator("main")).ToContainTextAsync("some authorization credentials may remain visible");
        await Expect(Page.Locator("main")).ToContainTextAsync("check reports before sharing them");
    }

    [TestCase("a/b", "200", "https://example.test/users/a%2Fb/orders", "OK", "true", "returns the response")]
    [TestCase("42", "201", "https://example.test/users/42/orders", "Created", "true", "returns the response")]
    [TestCase("Ada & Bo", "404", "https://example.test/users/Ada%20%26%20Bo/orders", "NotFound", "false", "throws HttpRequestException")]
    [TestCase("42", "500", "https://example.test/users/42/orders", "InternalServerError", "false", "throws HttpRequestException")]
    [TestCase("", "200", "nothing was sent", "none", "none", "is never reached")]
    [TestCase("..", "200", "nothing was sent", "none", "none", "is never reached")]
    public async Task The_Fetchly_example_follows_the_form(string user, string status, string address, string code, string success, string ensure)
    {
        await OpenAsync(Site.Named("fetchly"));
        await Get("status-select").SelectOptionAsync(status);
        await Get("user-input").FillAsync(user);
        await Expect(Page.Locator("#uri")).ToHaveTextAsync(address);
        await Expect(Page.Locator("#code-out")).ToHaveTextAsync(code);
        await Expect(Page.Locator("#success")).ToHaveTextAsync(success);
        await Expect(Page.Locator("#ensure")).ToHaveTextAsync(ensure);
        await Expect(Page.Locator("#code")).ToContainTextAsync($"request.PathParams[\"id\"] = \"{user}\";");
    }

    [TestCase("3.5", "10", "500", "Passes after 3.5 s, on check 8.", "Passes after 10 s. 6.5 s were wasted.")]
    [TestCase("3.5", "2", "500", "TimeoutException: Timed out after 00:00:02 waiting for order 42 to ship (attempts: 4).", "Fails after 2 s, and does not say why.")]
    [TestCase("1", "5", "2000", "Passes after 2 s, on check 2.", "Passes after 5 s. 4 s were wasted.")]
    public async Task The_Waitr_example_follows_the_sliders(string ready, string timeout, string interval, string waitr, string sleep)
    {
        await OpenAsync(Site.Named("waitr"));
        await Get("ready-input").FillAsync(ready);
        await Get("timeout-input").FillAsync(timeout);
        await Get("interval-input").FillAsync(interval);
        await ShowsAsync("waitr-result", waitr);
        await ShowsAsync("sleep-result", sleep);
    }
}
