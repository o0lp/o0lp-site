using System.Diagnostics;
using System.Globalization;

namespace O0lpSites.Suites.Live;

/// <summary>
/// The few things that must work on the published sites at any time, also on those from other repositories. A workflow
/// runs them through the day, so each one is quick, saves nothing, and sends few requests to code that has a daily limit.
/// </summary>
[Category("Live")]
public sealed class LiveSites : BrowserTest
{
    // Projects with an address of their own in projects.json come from other repositories. A new one joins by itself.
    private static IEnumerable<Site> SitesWithPages => Site.WithPages.Concat(Elsewhere());

    private static IEnumerable<Site> Forwarding => Site.All.Where(site => site.Redirect is not null);

    [SetUp]
    public void OnlyOnTheLiveSites() => Assume.That(Site.Live, "These tests need LIVE=true.");

    [TestCaseSource(nameof(SitesWithPages))]
    public async Task A_site_is_up(Site site)
    {
        var reply = await RequestAsync(site, "/");
        reply.Type.IsEqualTo("text/html", "content type");
        reply.Body.ContainsText("<title>", "start page");
        reply.Body.ContainsText(site.Host, "start page");
    }

    [TestCaseSource(nameof(Forwarding))]
    public async Task A_second_address_leads_to_its_site(Site site) =>
        (await RequestAsync(site, "/", HttpStatusCode.MovedPermanently)).Header("Location").IsEqualTo($"https://{site.Redirect}/", "target of the redirect");

    [Test]
    public async Task The_main_site_shows_every_project()
    {
        await OpenAsync(Site.Named("home"));
        foreach (var project in Projects())
        {
            await Expect(Get($"project-{project.Id}-link")).ToBeVisibleAsync();
        }
    }

    [Test]
    public async Task The_calorie_calculator_gives_an_estimate()
    {
        await OpenAsync(Site.Named("tdee-calculator"));
        await Get("age").FillAsync("30");
        await Get("weight").FillAsync("75");
        await Get("height-cm").FillAsync("175");
        await Get("sex-female").CheckAsync();
        await Get("activity").SelectOptionAsync("moderate");
        await Get("eligibility").CheckAsync();
        await Get("calculate").ClickAsync();
        await ShowsAsync("maintenance-value", "2,376");
    }

    /// <summary>An empty message is refused before anything is counted or mailed. Status 503 means that the form lost its mail address.</summary>
    [Test]
    public async Task The_contact_form_is_ready()
    {
        using var content = new StringContent("{\"message\":\" \"}", System.Text.Encoding.UTF8, "application/json");
        using var response = await Http.PostAsync(Site.Named("home").Address + "/api/contact", content);
        response.StatusCode.IsEqualTo(HttpStatusCode.UnprocessableEntity, "status");
    }

    [TestCase("fetchly-studio")]
    [TestCase("construction-estimator")]
    public async Task The_downloads_are_there(string folder)
    {
        var page = await RequestAsync(Site.Named(folder), "/download");
        var links = Regex.Matches(page.Body, "href=\"(/download/[^\"]+|https://github\\.com/[^\"]+/releases/download/[^\"]+)\"").Select(match => match.Groups[1].Value).Distinct().ToList();
        links.IsNotEmpty("downloads");
        foreach (var link in links)
        {
            // The live page can be older than this test for some minutes after a merge, so both kinds of link count.
            var file = link.StartsWith('/') ? (await RequestAsync(Site.Named(folder), link, HttpStatusCode.Redirect)).Header("Location") : link;
            // GitHub sends the browser on to the file. A file that is missing, or in a private repository, is a 404 here.
            using var response = await Http.SendAsync(new(HttpMethod.Head, file));
            response.StatusCode.IsEqualTo(HttpStatusCode.Redirect, $"status of {link}");
        }
    }

    [Test]
    public async Task Many_Skies_shows_the_forecast()
    {
        // A place that nobody asked for before, so that a kept answer can't hide a weather service that is slow.
        var (lat, lon) = (Math.Round(36 + (Random.Shared.NextDouble() * 5), 2), Math.Round(-104 + (Random.Shared.NextDouble() * 22), 2));
        var watch = Stopwatch.StartNew();
        var reply = await RequestAsync(FromElsewhere("many-skies"), string.Create(CultureInfo.InvariantCulture, $"/api/forecast?lat={lat}&lon={lon}"));
        watch.Elapsed.TotalSeconds.IsLessThan(10, $"seconds for the forecast of {lat}, {lon}");
        using var forecast = JsonDocument.Parse(reply.Body);
        forecast.RootElement.GetProperty("hours").GetArrayLength().IsGreaterThan(24, "hours in the forecast");

        await Page.AddInitScriptAsync($"localStorage.setItem('many-skies', '{JsonSerializer.Serialize(new { place = new { name = "Somewhere", lat, lon, tz = (string?)null } })}')");
        await Page.GotoAsync(FromElsewhere("many-skies").Address);
        await Expect(Get("temperature")).ToHaveTextAsync(new Regex("^-?[0-9]{1,3}°$"), new() { Timeout = 12_000 });
    }

    /// <summary>Starts today's game but doesn't finish it, so no score is sent.</summary>
    [Test]
    public async Task SportsCardle_asks_the_first_question_of_today()
    {
        await OpenAsync(FromElsewhere("sportscardle"));
        await Get("start").ClickAsync();
        await Expect(Get("guess")).ToBeVisibleAsync();
        var today = TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZoneInfo.FindSystemTimeZoneById(TimeZone)).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        (await RequestAsync(FromElsewhere("sportscardle"), $"/api/days/{today}/results?score=100")).Body.ContainsText("\"players\":", "comparison of scores");
    }

    /// <summary>Signing in needs the page, the API and its storage.</summary>
    [Test]
    public async Task The_practice_site_signs_a_customer_in()
    {
        await OpenAsync(FromElsewhere("practice-automation"), "/practice/login");
        await Get("username").FillAsync("standard");
        await Get("password").FillAsync("Practice123!");
        await Get("sign-in").ClickAsync();
        await ShowsAsync("user-name", "Sam Standard");
    }

    [Test]
    public async Task The_framework_documentation_opens_a_guide()
    {
        await Page.GotoAsync(FromElsewhere("automation-framework").Address);
        await Get("guide-link").ClickAsync();
        await Expect(Get("page-title")).ToBeVisibleAsync();
        await Expect(Page).ToHaveURLAsync(new Regex("/docs/"));
    }

    private static Site FromElsewhere(string id) => Elsewhere().Single(site => site.Folder == id);

    private static IEnumerable<Site> Elsewhere() =>
        Projects().Where(project => project.Address is not null).Select(project => new Site(project.Id, new Uri(project.Address!).Host, Ads: false, Redirect: null));

    private static List<Project> Projects() =>
        JsonSerializer.Deserialize<List<Project>>(File.ReadAllText(Path.Combine(Site.Repository, "sites", "home", "projects.json")), JsonSerializerOptions.Web)!;

    private sealed record Project(string Id, string? Address);
}
