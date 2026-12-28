using System.Buffers.Binary;
using System.Text.Json.Nodes;

namespace O0lpSites.Suites.Regression.Http;

/// <summary>What search engines and chat apps read.</summary>
[Category("Http")]
public sealed class SearchTests : SiteTest
{
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Every_page_describes_itself(Site site)
    {
        var titles = new List<string>();
        var descriptions = new List<string>();
        foreach (var path in await site.PagesAsync(Http))
        {
            var html = (await RequestAsync(site, path)).Body;
            var address = $"https://{site.Host}{path}";
            var title = Find(html, "<title>([^<]+)</title>");
            var description = Find(html, "<meta name=\"description\" content=\"([^\"]+)\"");
            titles.Add(title);
            descriptions.Add(description);
            Find(html, "<link rel=\"canonical\" href=\"([^\"]+)\"").IsEqualTo(address, $"canonical address of {path}");
            Find(html, "<meta property=\"og:url\" content=\"([^\"]+)\"").IsEqualTo(address, $"shared address of {path}");
            Find(html, "<meta property=\"og:title\" content=\"([^\"]+)\"").IsEqualTo(title.Trim(), $"shared title of {path}");
            Find(html, "<meta property=\"og:description\" content=\"([^\"]+)\"").IsEqualTo(description, $"shared description of {path}");
            foreach (Match data in Regex.Matches(html, "<script type=\"application/ld\\+json\">(.*?)</script>", RegexOptions.Singleline))
            {
                using var json = JsonDocument.Parse(data.Groups[1].Value);
                json.RootElement.GetProperty("@context").GetString().IsEqualTo("https://schema.org", $"structured data of {path}");
            }
        }

        titles.Distinct().HasCount(titles.Count, "different titles");
        descriptions.Distinct().HasCount(descriptions.Count, "different descriptions");
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task The_picture_for_shared_links_has_the_right_size(Site site)
    {
        var picture = await RequestAsync(site, "/social.png");
        picture.Type.IsEqualTo("image/png", "content type");
        // A PNG file starts with 16 fixed bytes, and then has its width and height.
        BinaryPrimitives.ReadInt32BigEndian(picture.Bytes.AsSpan(16)).IsEqualTo(1200, "width");
        BinaryPrimitives.ReadInt32BigEndian(picture.Bytes.AsSpan(20)).IsEqualTo(630, "height");
    }

    /// <summary>On 2026-12-28, Google showed a blank globe and the address twice. It reads no SVG icons, and takes the name from this data.</summary>
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Google_can_show_the_icon_and_the_name(Site site)
    {
        var html = (await RequestAsync(site, "/")).Body;
        Regex.Matches(html, "<link rel=\"icon\" href=\"([^\"]+)\"").Select(link => link.Groups[1].Value).SequenceEquals(["/icon-192.png"], "icons");
        var icon = await RequestAsync(site, "/icon-192.png");
        icon.Type.IsEqualTo("image/png", "content type");
        BinaryPrimitives.ReadInt32BigEndian(icon.Bytes.AsSpan(16)).IsEqualTo(192, "width");
        BinaryPrimitives.ReadInt32BigEndian(icon.Bytes.AsSpan(20)).IsEqualTo(192, "height");

        // The drawing that it is made from keeps its address, because pages show it and others may link to it.
        (await RequestAsync(site, "/icon.svg")).Type.IsEqualTo("image/svg+xml", "content type of the drawing");

        var name = Find(html, "<meta property=\"og:site_name\" content=\"([^\"]+)\"");
        var sites = Regex.Matches(html, "<script type=\"application/ld\\+json\">(.*?)</script>", RegexOptions.Singleline)
            .Select(data => JsonNode.Parse(data.Groups[1].Value)!)
            .SelectMany(data => data["@graph"]?.AsArray().Select(part => part!) ?? [data])
            .Where(data => (string?)data["@type"] == "WebSite")
            .Select(data => $"{data["name"]} at {data["url"]}");
        sites.SequenceEquals([$"{name} at https://{site.Host}/"], "names for Google");
    }

    [Test]
    public async Task Ads_txt_names_the_publisher_once_there_is_one()
    {
        using var config = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(Site.Repository, "config.json")));
        var publisher = config.RootElement.GetProperty("adsensePublisherId").GetString()!;
        if (publisher.Length == 0)
        {
            await RequestAsync(Site.Named("home"), "/ads.txt", HttpStatusCode.NotFound);
            await RequestAsync(Site.Named("home"), "/app-ads.txt", HttpStatusCode.NotFound);
            return;
        }

        foreach (var name in new[] { "ads.txt", "app-ads.txt" })
        {
            (await RequestAsync(Site.Named("home"), $"/{name}")).Body.Trim().IsEqualTo($"google.com, {publisher.Replace("ca-", "")}, DIRECT, f08c47fec0942fa0", name);
        }
    }

    [Test]
    public async Task The_unannounced_game_links_only_to_the_main_site_and_the_support_pages()
    {
        var html = (await RequestAsync(Site.Named("soon"), "/")).Body;
        Regex.Matches(html, "<a[^>]* href=\"(https?://[^\"]+)\"").Select(link => link.Groups[1].Value)
            .Except(["https://o0lp.com/", "https://o0lp.com/privacy", "https://o0lp.com/legal#soon", "https://o0lp.com/contact?about=soon", "https://github.com/sponsors/o0lp", "https://buymeacoffee.com/greggismonb"])
            .IsEmpty("other links");
    }

    private static string Find(string html, string pattern) => Regex.Match(html, pattern).Groups[1].Value;
}
