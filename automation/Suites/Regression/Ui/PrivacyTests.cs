namespace O0lpSites.Suites.Regression.Ui;

/// <summary>Visitors outside Europe can change their mind on every site. No automated browser is ever counted.</summary>
[Category("Ui")]
public sealed class PrivacyTests : BrowserTest
{
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task A_visitor_can_refuse_and_change_that_later(Site site)
    {
        await OpenAsync(site);
        await Get("privacy-choices").ClickAsync();
        await Expect(Get("privacy-message")).ToBeVisibleAsync();
        await Get("privacy-denied").ClickAsync();
        await ChoseAsync("denied");

        await Get("privacy-choices").ClickAsync();
        await Get("privacy-granted").ClickAsync();
        await ChoseAsync("granted");
        OutsideRequests.IsEmpty("requests to other sites, even after the visitor agreed");
    }

    /// <summary>The page reloads after an answer, so wait for the answer and not for the page that is about to go.</summary>
    private async Task ChoseAsync(string answer)
    {
        // Not with WaitForFunctionAsync: it runs its text with eval, which the strict security policy of some sites blocks.
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        await ReadyAsync();
        (await Context.CookiesAsync()).Select(cookie => $"{cookie.Name}={cookie.Value}").HasSameItemsAs([$"o0lp_privacy={answer}"], $"cookies after the answer {answer}");
    }
}

/// <summary>In Europe, the site asks before it stores anything.</summary>
[Category("Ui")]
public sealed class EuropeanPrivacyTests : BrowserTest
{
    protected override string TimeZone => "Europe/Copenhagen";

    private static IEnumerable<Site> WithAds => Site.WithPages.Where(site => site.Ads);

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task A_visitor_is_asked_once(Site site)
    {
        await OpenPageWithoutAdsAsync(site);
        await Expect(Get("privacy-message")).ToBeVisibleAsync();
        (await Context.CookiesAsync()).IsEmpty("cookies before the answer");
        await Expect(Get("privacy-message-policy")).ToHaveAttributeAsync("href", "https://o0lp.com/privacy");
        await Get("privacy-denied").ClickAsync();
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        await OpenPageWithoutAdsAsync(site);
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        (await Context.CookiesAsync()).Select(cookie => $"{cookie.Name}={cookie.Value}").HasSameItemsAs(["o0lp_privacy=denied"], "cookies after refusing");
    }

    /// <summary>Google never asks an automated browser, so this can only check that nothing else happens first. tests/privacy.spec.js checks the rest.</summary>
    [TestCaseSource(nameof(WithAds))]
    public async Task A_page_with_ads_leaves_the_question_to_Google(Site site)
    {
        await OpenAsync(site);
        await Expect(Page.Locator("script[data-ads='true']")).ToHaveCountAsync(1);
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        (await Context.CookiesAsync()).IsEmpty("cookies before the answer");
        OutsideRequests.IsEmpty("requests to other sites before the answer");
    }

    /// <summary>A page that doesn't exist never has ads, so there the site asks by itself.</summary>
    private Task OpenPageWithoutAdsAsync(Site site) =>
        site.Ads ? OpenAsync(site, "/no-such-page", HttpStatusCode.NotFound) : OpenAsync(site);
}
