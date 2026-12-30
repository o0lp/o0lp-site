namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The tour of each start page. An automated browser gets no question, so tests/tour.spec.js checks that one.</summary>
[Category("Ui")]
public sealed class TourTests : BrowserTest
{
    private static IEnumerable<Site> WithTour => Site.WithPages.Where(site => File.Exists(Path.Combine(Site.Repository, "sites", site.Folder, "tour.json")));

    [TestCaseSource(nameof(WithTour))]
    public async Task The_tour_goes_through_its_steps_and_back(Site site)
    {
        await OpenAsync(site);
        await Expect(Get("tour-question")).ToHaveCountAsync(0);
        await Get("tour-start").ClickAsync();
        var first = await Get("tour-title").InnerTextAsync();
        await Get("tour-next").ClickAsync();
        await Expect(Get("tour-title")).Not.ToHaveTextAsync(first);
        await Get("tour-back").ClickAsync();
        await ShowsAsync("tour-title", first);
        await Get("tour-close").ClickAsync();
        await Expect(Get("tour")).ToHaveCountAsync(0);

        await Get("tour-start").ClickAsync();
        var count = int.Parse((await Get("tour-count").InnerTextAsync()).Split(' ')[^1], System.Globalization.CultureInfo.InvariantCulture);
        for (var step = 1; step < count; step++)
        {
            await ShowsAsync("tour-count", $"{step} of {count}");
            await Get("tour-next").ClickAsync();
        }

        await Get("tour-done").ClickAsync();
        await Expect(Get("tour")).ToHaveCountAsync(0);
        OutsideRequests.IsEmpty("requests to other sites");
    }
}
