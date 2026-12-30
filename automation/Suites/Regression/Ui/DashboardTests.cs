namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The dashboard of TDEE Fit, where somebody lands after calculating.</summary>
[Category("Ui")]
public sealed class DashboardTests : BrowserTest
{
    private static readonly Site Calculator = Site.Named("tdee-fit");

    [Test]
    public async Task It_starts_empty_and_shows_every_feature()
    {
        await OpenAsync(Calculator, "/dashboard");
        await Expect(Get("dash-none")).ToBeVisibleAsync();
        await Expect(Get("results")).ToBeHiddenAsync();
        await Expect(Get("delete-results")).ToBeHiddenAsync();
        await Expect(Get("feature-here-calculator")).ToContainTextAsync("Unlocked");
        await Expect(Get("feature-app-meal-plan")).ToContainTextAsync("Comes with the app");
        await Expect(Get("feature-pro-insights")).ToContainTextAsync("Locked. Pro");
        await Expect(Get("feature-plus-plus-and-pro")).ToContainTextAsync("Locked. Plus");
        await Get("dash-calculate").ClickAsync();
        await Expect(Get("calculator")).ToBeVisibleAsync();
    }

    [Test]
    public async Task Results_of_two_days_make_graphs()
    {
        await SaveAsync();
        await ShowsAsync("tile-days", "2");
        await ShowsAsync("tile-weight", "75 kg");
        // 10 × 75 + 6.25 × 175 − 5 × 30 − 161 = 1,532.75, times 1.55.
        await ShowsAsync("maintenance-value", "2,376");
        await Expect(Get("tile-weight-note")).ToContainTextAsync("−2 kg since Nov 1, 2026");
        await Expect(Get("graph-weight")).ToBeVisibleAsync();
        await Expect(Get("graph-calories")).ToBeVisibleAsync();
        await Expect(Get("history-table").GetByRole(AriaRole.Row)).ToHaveCountAsync(3);
    }

    [Test]
    public async Task The_result_can_be_copied_and_printed()
    {
        await SaveAsync();
        var copied = await CopyAsync(async () =>
        {
            await Get("copy-result").ClickAsync();
            await ShowsAsync("copy-status", "Copied");
        });
        copied.ContainsText("TDEE estimate: 2,376 kcal a day");
        await Page.EvaluateAsync("window.print = () => { document.body.dataset.printed = 'true'; }");
        await Get("print-result").ClickAsync();
        await Expect(Page.Locator("body")).ToHaveAttributeAsync("data-printed", "true");
    }

    [Test]
    public async Task Deleting_the_results_asks_first()
    {
        await SaveAsync();
        await Get("delete-results").ClickAsync();
        await Get("delete-no").ClickAsync();
        await Expect(Get("delete-sure")).ToBeHiddenAsync();
        await ShowsAsync("tile-days", "2");
        await Get("delete-results").ClickAsync();
        await Get("delete-yes").ClickAsync();
        await ShowsAsync("delete-status", "Your results are deleted.");
        await OpenAsync(Calculator, "/dashboard");
        await Expect(Get("dash-none")).ToBeVisibleAsync();
    }

    /// <summary>Opens the dashboard of somebody who calculated on two days.</summary>
    private async Task SaveAsync()
    {
        await OpenAsync(Calculator, "/dashboard");
        await Page.EvaluateAsync("localStorage.setItem('tdee-numbers', JSON.stringify({ v: 1, days: [['2026-11-01', 77], ['2026-12-01', 75]].map(([day, weight]) => ({ day, weight, age: 30, height: 175, sex: 'female', units: 'metric', activity: 'moderate' })) }))");
        await OpenAsync(Calculator, "/dashboard");
    }
}
