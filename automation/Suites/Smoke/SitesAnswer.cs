namespace O0lpSites.Suites.Smoke;

/// <summary>Every site answers over HTTP. When this fails, nothing else is worth testing.</summary>
[Category("Smoke")]
public sealed class SitesAnswer : SiteTest
{
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task A_site_serves_its_start_page(Site site)
    {
        var reply = await RequestAsync(site, "/");
        reply.Type.IsEqualTo("text/html", "content type");
        reply.Body.ContainsText($"<link rel=\"canonical\" href=\"https://{site.Host}/\">");
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task A_site_tells_search_engines_what_it_has(Site site)
    {
        (await RequestAsync(site, "/robots.txt")).Body.ContainsText($"Sitemap: https://{site.Host}/sitemap.xml");
        (await RequestAsync(site, "/sitemap.xml")).Body.ContainsText($"<loc>https://{site.Host}/</loc>");
    }

    [Test]
    public async Task The_script_that_other_repositories_load_is_there()
    {
        // practice-automation and the framework's documentation load it from this address.
        var reply = await RequestAsync(Site.Named("home"), "/shared/site.js");
        reply.Type.IsEqualTo("text/javascript", "content type");
        reply.Body.ContainsText("G-E60BNN29BN");
    }
}
