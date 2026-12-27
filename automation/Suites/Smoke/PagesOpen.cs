namespace O0lpSites.Suites.Smoke;

/// <summary>Every page opens in a browser without script errors. New pages join by themselves.</summary>
[Category("Smoke")]
public sealed class PagesOpen : BrowserTest
{
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Pages_open_without_errors(Site site)
    {
        var problems = new List<string>();
        Page.PageError += (_, error) => problems.Add(error);
        Page.Console += (_, message) =>
        {
            if (message.Type == "error")
            {
                problems.Add(message.Text);
            }
        };

        var pages = await site.PagesAsync(Http);
        pages.IsNotEmpty("pages in the sitemap");
        foreach (var path in pages)
        {
            await OpenAsync(site, path);
            await CheckPageAsync(site, path);
        }

        problems.IsEmpty("script errors");

        // The browser itself reports a page that answers 404 as an error, so this one comes last.
        await OpenAsync(site, "/no-such-page", HttpStatusCode.NotFound);
        await CheckPageAsync(site, "/404");
        await Expect(Page.GetByRole(AriaRole.Main).GetByRole(AriaRole.Link).First).ToBeVisibleAsync();
        OutsideRequests.IsEmpty("requests to other sites");
    }

    private async Task CheckPageAsync(Site site, string path)
    {
        await Expect(Get("page-title")).ToBeVisibleAsync();
        await Expect(Get("privacy-choices")).ToBeVisibleAsync();
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);

        // What scripts add to the page needs test ids too. The build checks the rest.
        var controls = await Page.Locator(Controls).EvaluateAllAsync<string[]>("controls => controls.map((control) => control.dataset.testid ?? `without a test id: ${control.outerHTML.slice(0, 90)}`)");
        controls.Where(control => control.StartsWith("without", StringComparison.Ordinal)).IsEmpty($"controls on {path}");
        foreach (var control in controls)
        {
            Evidence.Add("needs", $"{new Uri(site.Address).Host}|{control}");
        }

        Evidence.Add("page", site.Folder + path);
    }
}
