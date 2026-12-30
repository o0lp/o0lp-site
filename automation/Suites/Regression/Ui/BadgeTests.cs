namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The badges of TDEE Fit: the page with all of them, the card, and how to turn them off.</summary>
[Category("Ui")]
public sealed class BadgeTests : BrowserTest
{
    private static readonly Site Calculator = Site.Named("tdee-fit");

    [Test]
    public async Task A_badge_goes_on_the_card_and_off_again()
    {
        await EarnAsync("web-first", "web-pi", "web-copy", "web-clear");
        // These four, and those for the day and the month in which the test runs.
        await Expect(Get("badges-total")).ToHaveTextAsync(new Regex(@"^([4-9]|1\d) of \d{3}$"));
        await Expect(Get("badges-best").Locator("figure")).ToHaveCountAsync(3);
        await Get("badge-show-web-clear").ClickAsync();
        await Expect(Get("badge-show-web-clear")).ToHaveAttributeAsync("aria-pressed", "true");
        await Expect(Get("badges-best").Locator("figure")).ToHaveCountAsync(3);
        await Expect(Get("badge-web-shown")).ToContainTextAsync("Earned");

        await Page.ReloadAsync();
        await Expect(Get("badges-best")).ToContainTextAsync("Clean Plate");
        await Get("badge-show-web-clear").ClickAsync();
        await Expect(Get("badges-best")).Not.ToContainTextAsync("Clean Plate");
    }

    /// <summary>Also those for the day, the month and the hour in which the test runs, which nobody can list here.</summary>
    [Test]
    public async Task Every_badge_that_somebody_has_can_go_on_the_card()
    {
        await EarnAsync("web-first", "web-copy");
        var ids = await Page.Locator("[data-testid^='badge-show-']").EvaluateAllAsync<string[]>("buttons => buttons.map((button) => button.dataset.testid)");
        (ids.Length >= 4).IsTrue($"{ids.Length} badges, with those for the day and the month");
        foreach (var id in ids)
        {
            if (await Get(id).GetAttributeAsync("aria-pressed") == "false") await Get(id).ClickAsync();
            else { await Get(id).ClickAsync(); await Get(id).ClickAsync(); }

            await Expect(Get(id)).ToHaveAttributeAsync("aria-pressed", "true");
            await Expect(Get(id)).ToHaveTextAsync("On your card");
        }
    }

    [Test]
    public async Task The_card_keeps_one_badge()
    {
        await EarnAsync("web-first");
        await Page.EvaluateAsync("() => localStorage.setItem('tdee-badges', JSON.stringify({ ...JSON.parse(localStorage.getItem('tdee-badges')), shown: ['web-first'] }))");
        await Page.ReloadAsync();
        await Expect(Get("badges-best").Locator("figure")).ToHaveCountAsync(1);
        await Get("badge-show-web-first").ClickAsync();
        await ShowsAsync("badges-told", "Your card needs one badge. Choose another one first.");
        await Expect(Get("badge-show-web-first")).ToHaveAttributeAsync("aria-pressed", "true");
    }

    [Test]
    public async Task The_card_can_be_shared_as_a_picture()
    {
        await EarnAsync("web-first");
        var download = await Page.RunAndWaitForDownloadAsync(() => Get("badges-share").ClickAsync());
        download.SuggestedFilename.IsEqualTo("my-badges.png", "name of the picture");
        await ShowsAsync("badges-told", "The picture of your card is in your downloads.");
        await Expect(Get("badge-web-shared")).ToContainTextAsync("Earned");
    }

    [Test]
    public async Task Turning_badges_off_asks_first_and_loses_nothing()
    {
        await EarnAsync("web-first");
        await Get("badges-on").ClickAsync();
        await ShowsAsync("badges-sure-title", "Turn badges off?");
        await Get("badges-sure-no").ClickAsync();
        await Expect(Get("badges-on")).ToBeCheckedAsync();

        await Get("badges-on").ClickAsync();
        await Get("badges-sure-yes").ClickAsync();
        await Expect(Get("badges-on")).Not.ToBeCheckedAsync();
        await Expect(Get("badges-mine")).ToBeHiddenAsync();
        await Expect(Get("nav-badges")).ToBeHiddenAsync();

        await OpenAsync(Calculator, "/badges");
        await Get("badges-on").ClickAsync();
        await Expect(Get("badge-web-first")).ToContainTextAsync("Earned");
        await Expect(Get("nav-badges")).ToBeVisibleAsync();
    }

    [Test]
    public async Task The_messages_can_be_put_away_and_turned_off()
    {
        await OpenAsync(Calculator, "/about");
        await Get("calculate-link").ScrollIntoViewIfNeededAsync();
        await Expect(Get("badge-news")).ToContainTextAsync("New badge");
        await Page.WaitForFunctionAsync("JSON.parse(localStorage.getItem('tdee-badges')).had.includes('read:about')");
        await Get("badge-news-close").ClickAsync();
        await Expect(Get("badge-news")).ToHaveCountAsync(0);

        await OpenAsync(Calculator, "/badges");
        await Get("badges-tell").ClickAsync();
        await ShowsAsync("badges-sure-title", "Turn these messages off?");
        await Get("badges-sure-yes").ClickAsync();
        await Expect(Get("badges-tell")).Not.ToBeCheckedAsync();
        await OpenAsync(Calculator, "/nutrition");
        await Get("calculate-link").ScrollIntoViewIfNeededAsync();
        await Page.WaitForFunctionAsync("localStorage.getItem('tdee-badges').includes('web-nutrition')");
        await Expect(Get("badge-news")).ToHaveCountAsync(0);
    }

    /// <summary>Opens the page of somebody who has these badges.</summary>
    private async Task EarnAsync(params string[] ids)
    {
        await OpenAsync(Calculator, "/badges");
        await Page.EvaluateAsync("ids => localStorage.setItem('tdee-badges', JSON.stringify({ earned: Object.fromEntries(ids.map((id) => [id, '2026-12-29'])), had: [] }))", ids);
        await OpenAsync(Calculator, "/badges");
    }
}
