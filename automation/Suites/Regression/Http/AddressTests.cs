using System.Text;

namespace O0lpSites.Suites.Regression.Http;

/// <summary>Each page has one address, and every answer carries the headers that the build asked for.</summary>
[Category("Http")]
public sealed class AddressTests : SiteTest
{
    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Every_page_answers_with_safe_headers(Site site)
    {
        foreach (var path in await site.PagesAsync(Http))
        {
            var reply = await RequestAsync(site, path);
            reply.Type.IsEqualTo("text/html", $"content type of {path}");
            // Cloudflare doesn't name the encoding, so the page must. Browsers look for it in the first 1,024 bytes only.
            Encoding.UTF8.GetString(reply.Bytes, 0, Math.Min(reply.Bytes.Length, 1024)).ToLowerInvariant().ContainsText("<meta charset=\"utf-8\"", $"encoding of {path}");
            CheckHeaders(site, path, reply);
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Other_spellings_lead_to_the_one_address(Site site)
    {
        await RedirectsAsync(site, "/index.html", "/");
        var pages = await site.PagesAsync(Http);
        foreach (var path in pages.Where(path => path != "/"))
        {
            await RedirectsAsync(site, $"{path}/", path);
            // A page with other pages below it is the index of a folder.
            var file = pages.Any(other => other.StartsWith($"{path}/", StringComparison.Ordinal)) ? $"{path}/index.html" : $"{path}.html";
            await RedirectsAsync(site, $"{file}?from=mail", $"{path}?from=mail");
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task An_unknown_address_is_a_real_404(Site site)
    {
        foreach (var path in new[] { "/no-such-page", "/no/such/page.html", "/site.json", "/build.mjs", "/worker.js", "/_headers" })
        {
            var reply = await RequestAsync(site, path, HttpStatusCode.NotFound);
            reply.Body.ContainsText("<meta name=\"robots\" content=\"noindex\">", $"{path} is kept out of search engines");
            CheckHeaders(site, path, reply);
        }
    }

    [TestCaseSource(typeof(Site), nameof(Site.WithPages))]
    public async Task Pages_can_only_be_read(Site site)
    {
        foreach (var method in new[] { HttpMethod.Post, HttpMethod.Put, HttpMethod.Delete })
        {
            await RequestAsync(site, "/", HttpStatusCode.MethodNotAllowed, method);
        }

        var head = await RequestAsync(site, "/", method: HttpMethod.Head);
        head.Bytes.IsEmpty("body of a HEAD answer");
        head.Type.IsEqualTo("text/html", "content type of a HEAD answer");
    }

    [TestCase("/", "https://o0lp.com/")]
    [TestCase("/privacy?from=mail", "https://o0lp.com/privacy?from=mail")]
    public async Task The_www_address_leads_to_the_main_site(string path, string target)
    {
        var reply = await RequestAsync(Site.Named("www"), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo(target, "target of the redirect");
    }

    /// <summary>The files are too large for a static site. Our address stays the same when they move.</summary>
    [TestCase("fetchly-studio", 6)]
    [TestCase("bidcarver", 5)]
    public async Task A_download_leads_to_the_file_of_that_name(string folder, int count)
    {
        var page = await RequestAsync(Site.Named(folder), "/download");
        var links = Regex.Matches(page.Body, "href=\"(/download/[^\"]+)\"").Select(match => match.Groups[1].Value).Distinct().ToList();
        links.HasCount(count, "downloads");
        foreach (var link in links)
        {
            var reply = await RequestAsync(Site.Named(folder), link, HttpStatusCode.Redirect);
            reply.Header("Location")!.StartsWith("https://github.com/o0lp/", StringComparison.Ordinal).IsTrue($"{link} leads to our files");
            reply.Header("Location")!.EndsWith(link["/download".Length..], StringComparison.Ordinal).IsTrue($"{link} leads to the file of that name");
        }

        await RequestAsync(Site.Named(folder), "/download/no-such-file.zip", HttpStatusCode.NotFound);
    }

    [TestCase("/", "https://manyskiesweather.com/")]
    [TestCase("/radar?from=mail", "https://manyskiesweather.com/radar?from=mail")]
    public async Task The_address_without_a_hyphen_leads_to_Many_Skies(string path, string target)
    {
        var reply = await RequestAsync(Site.Named("manyskies"), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo(target, "target of the redirect");
    }

    [TestCase("/")]
    [TestCase("/?from=mail")]
    public async Task The_address_with_a_hyphen_leads_to_SportsCardle(string path)
    {
        var reply = await RequestAsync(Site.Named("sports-cardle"), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo($"https://sportscardle.com{path}", "target of the redirect");
    }

    [TestCase("construction-estimator", "/")]
    [TestCase("construction-estimator", "/guide/takeoff?from=app")]
    [TestCase("bidcarver-o0lp-com", "/")]
    [TestCase("bidcarver-o0lp-com", "/download?from=mail")]
    [TestCase("www-bidcarver-com", "/")]
    [TestCase("www-bidcarver-com", "/download?from=mail")]
    public async Task The_other_addresses_lead_to_Bidcarver(string folder, string path)
    {
        var target = $"https://bidcarver.com{path}";
        var reply = await RequestAsync(Site.Named(folder), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo(target, "target of the redirect");
    }

    [TestCase("fetchly-app", "/")]
    [TestCase("fetchly-app", "/guide/sign-in?from=app")]
    [TestCase("fetchly-app", "/download/Fetchly-windows-x64.zip")]
    [TestCase("www-fetchlystudio-com", "/")]
    [TestCase("www-fetchlystudio-com", "/download?from=mail")]
    public async Task The_other_addresses_lead_to_the_site_of_Fetchly_App(string folder, string path)
    {
        var target = $"https://fetchlystudio.com{path}";
        var reply = await RequestAsync(Site.Named(folder), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo(target, "target of the redirect");
    }

    [TestCase("tdee-calculator", "/")]
    [TestCase("tdee-calculator", "/how-tdee-is-calculated?from=mail")]
    [TestCase("www-tdeefit-com", "/")]
    [TestCase("www-tdeefit-com", "/app-help?from=app")]
    public async Task The_other_addresses_lead_to_TDEE_Fit(string folder, string path)
    {
        var target = $"https://tdeefit.com{path}";
        var reply = await RequestAsync(Site.Named(folder), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo(target, "target of the redirect");
    }

    [TestCase("/")]
    [TestCase("/practice/login?sandbox=mine")]
    public async Task The_www_address_leads_to_the_practice_site(string path)
    {
        var reply = await RequestAsync(Site.Named("www-testersplayground-com"), path, HttpStatusCode.MovedPermanently);
        reply.Header("Location").IsEqualTo($"https://testersplayground.com{path}", "target of the redirect");
    }

    private async Task RedirectsAsync(Site site, string from, string to)
    {
        var reply = await RequestAsync(site, from, HttpStatusCode.TemporaryRedirect);
        reply.Header("Location").Replace(site.Address, "").IsEqualTo(to, $"{site.Host}{from} leads to");
    }

    private static void CheckHeaders(Site site, string path, Reply reply)
    {
        reply.Header("X-Content-Type-Options").IsEqualTo("nosniff", $"X-Content-Type-Options of {path}");
        reply.Header("Referrer-Policy").IsEqualTo("strict-origin-when-cross-origin", $"Referrer-Policy of {path}");
        reply.Header("Permissions-Policy").ContainsText("geolocation=()", $"Permissions-Policy of {path}");
        // Without no-transform, Cloudflare adds a script of its own to the page.
        reply.Header("Cache-Control").ContainsText("no-transform", $"Cache-Control of {path}");
        var policy = reply.Header("Content-Security-Policy");
        policy.ContainsText("frame-ancestors 'self'", $"no other site may frame {path}");
        policy.ContainsText("object-src 'none'", $"no plugins on {path}");
        if (!site.Ads)
        {
            policy.ContainsText("default-src 'self'", $"{path} may load only its own files");
        }
    }
}
