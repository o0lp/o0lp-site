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

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task A_visitor_is_asked_once(Site site)
    {
        await OpenAsync(site);
        await Expect(Get("privacy-message")).ToBeVisibleAsync();
        (await Context.CookiesAsync()).IsEmpty("cookies before the answer");
        await Expect(Get("privacy-message-policy")).ToHaveAttributeAsync("href", "https://o0lp.com/privacy");
        await Get("privacy-denied").ClickAsync();
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        await OpenAsync(site);
        await Expect(Get("privacy-message")).ToHaveCountAsync(0);
        (await Context.CookiesAsync()).Select(cookie => $"{cookie.Name}={cookie.Value}").HasSameItemsAs(["o0lp_privacy=denied"], "cookies after refusing");
    }
}
