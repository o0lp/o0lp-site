namespace O0lpSites.Suites.Regression.Http;

/// <summary>Every link and every file that a page needs exists.</summary>
[Category("Http")]
public sealed class FileTests : SiteTest
{
    private static readonly Dictionary<string, string> Types = new()
    {
        [".css"] = "text/css",
        [".js"] = "text/javascript",
        [".svg"] = "image/svg+xml",
        [".png"] = "image/png",
        [".webp"] = "image/webp",
        [".woff2"] = "font/woff2",
    };

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Every_file_that_a_page_uses_answers(Site site)
    {
        var files = new HashSet<string>();
        foreach (var path in await site.PagesAsync(Http))
        {
            var html = (await RequestAsync(site, path)).Body;
            files.UnionWith(Regex.Matches(html, "<(?:script|img|source|link)[^>]*? (?:src|href)=\"(/[^\"]+)\"").Select(match => match.Groups[1].Value));
            files.UnionWith(Regex.Matches(html, " srcset=\"([^\"]+)\"").SelectMany(match => match.Groups[1].Value.Split(',')).Select(part => part.Trim().Split(' ')[0]));
        }

        foreach (var sheet in files.Where(file => file.EndsWith(".css", StringComparison.Ordinal)).ToList())
        {
            var css = (await RequestAsync(site, sheet)).Body;
            files.UnionWith(Regex.Matches(css, "url\\([\"']?([^\"')]+)").Select(match => match.Groups[1].Value).Where(address => !address.StartsWith("data:", StringComparison.Ordinal) && !address.StartsWith('#'))
                .Select(address => new Uri(new Uri(site.Address + sheet), address).AbsolutePath));
        }

        files.IsNotEmpty("files");
        foreach (var file in files)
        {
            var reply = await RequestAsync(site, file);
            reply.Bytes.IsNotEmpty($"content of {file}");
            if (Types.TryGetValue(Path.GetExtension(file), out var type))
            {
                reply.Type.IsEqualTo(type, $"content type of {file}");
            }
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Every_link_to_an_o0lp_site_works(Site site)
    {
        var links = new HashSet<string>();
        foreach (var path in (await site.PagesAsync(Http)).Append("/no-such-page"))
        {
            var html = await Http.SendAsync(new(HttpMethod.Get, site.Address + path));
            var from = new Uri(site.Address + path);
            links.UnionWith(Regex.Matches(await html.Content.ReadAsStringAsync(), "<a[^>]*? href=\"([^\"]+)\"").Select(match => new Uri(from, WebUtility.HtmlDecode(match.Groups[1].Value)))
                .Where(link => link.Scheme is "http" or "https")
                // A download leads to a file on GitHub. AddressTests checks each one.
                .Where(link => !link.AbsolutePath.StartsWith("/download/", StringComparison.Ordinal)).Select(link => link.AbsoluteUri));
        }

        // Four sites have a repository of their own. An o0lp.com address that nobody knows is a dead link.
        links.Where(link => new Uri(link).Host is var host && host.EndsWith(".o0lp.com", StringComparison.Ordinal) && host is not ("practice-automation.o0lp.com" or "automation-framework.o0lp.com" or "many-skies.o0lp.com" or "sportscardle.o0lp.com") && Site.Localize(link) is null)
            .IsEmpty("links to o0lp sites that don't exist");

        foreach (var link in links.Except([site.Address + "/no-such-page"]).Select(Site.Localize).OfType<string>().Where(link => !link.Contains("/no-such-page")))
        {
            var target = new Uri(link);
            using var response = await Http.GetAsync(target.GetLeftPart(UriPartial.Query));
            response.StatusCode.IsEqualTo(HttpStatusCode.OK, $"status of {link}");
            if (target.Fragment.Length > 1)
            {
                (await response.Content.ReadAsStringAsync()).ContainsText($" id=\"{Uri.UnescapeDataString(target.Fragment[1..])}\"", $"the part of the page that {link} points to");
            }
        }
    }
}
