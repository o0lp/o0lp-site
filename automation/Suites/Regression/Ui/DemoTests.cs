namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The demo videos of the desktop apps and the packages. They play from memory, because Cloudflare's static files can't be read in parts.</summary>
[Category("Ui")]
public sealed class DemoTests : BrowserTest
{
    [TestCase("fetchly-studio", "flow")]
    [TestCase("fetchly-studio", "code")]
    [TestCase("fetchly-studio", "tour", "job-tour")]
    [TestCase("fetchly-studio", "chain", "job-chain")]
    [TestCase("fetchly-studio", "data-table", "job-table")]
    [TestCase("fetchly-studio", "curl", "job-curl")]
    [TestCase("bidcarver", "tour")]
    [TestCase("bidcarver", "takeoff")]
    [TestCase("bidcarver", "sources")]
    [TestCase("bidcarver", "revisions")]
    [TestCase("softly", "tour")]
    [TestCase("fetchly", "tour")]
    [TestCase("waitr", "tour")]
    public async Task A_demo_plays_and_each_chapter_jumps_to_its_moment(string site, string demo, string? tab = null)
    {
        // Otherwise the first demo starts by itself.
        await Page.EmulateMediaAsync(new() { ReducedMotion = ReducedMotion.Reduce });
        await OpenAsync(Site.Named(site));
        if (tab is not null)
        {
            await Get(tab).ClickAsync();
            await Expect(Get(tab)).ToHaveAttributeAsync("aria-selected", "true");
        }

        await Get($"demo-{demo}-play").ClickAsync();
        await Expect(Get($"demo-{demo}")).ToHaveAttributeAsync("data-state", "playing");
        await Expect(Get($"demo-{demo}-play")).ToBeHiddenAsync();

        var chapters = Get($"demo-{demo}").Locator("[data-at]");
        var count = await chapters.CountAsync();
        (count >= 2).IsTrue("a demo has chapters");
        for (var number = count; number > 0; number--)
        {
            var chapter = Get($"demo-{demo}-chapter-{number}");
            await chapter.ClickAsync();
            await Expect(chapter).ToHaveAttributeAsync("aria-current", "");
        }
    }
}
