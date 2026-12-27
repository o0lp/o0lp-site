using System.Net.Sockets;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace O0lpSites.Suites.Support;

/// <summary>One site in the <c>sites/</c> folder of this repository.</summary>
public sealed record Site(string Folder, string Host, bool Ads, string? Redirect)
{
    /// <summary>Whether the tests run against the published sites. Set <c>LIVE=true</c> for that.</summary>
    public static bool Live { get; } = Environment.GetEnvironmentVariable("LIVE") == "true";

    /// <summary>The folder of this repository.</summary>
    public static string Repository { get; } = FindRepository();

    /// <summary>Every folder in <c>sites/</c>, so a new site is tested without any change here.</summary>
    public static IReadOnlyList<Site> All { get; } =
        [.. Directory.EnumerateFiles(Path.Combine(Repository, "sites"), "site.json", SearchOption.AllDirectories).Order(StringComparer.Ordinal).Select(Read)];

    /// <summary>The sites with pages. The others only send visitors elsewhere.</summary>
    public static IEnumerable<Site> WithPages => All.Where(site => site.Redirect is null);

    /// <summary>Where the site answers during this run, without a slash at the end.</summary>
    public string Address => Live ? $"https://{Host}" : $"http://{Folder}.localhost:{Environment.GetEnvironmentVariable("PORT") ?? "4173"}";

    public static Site Named(string folder) => All.Single(site => site.Folder == folder);

    /// <summary>Turns an address as visitors see it, such as <c>https://softly.o0lp.com/docs</c>, into the one for this run.</summary>
    /// <returns><see langword="null"/> when no site in this repository has that address.</returns>
    public static string? Localize(string address)
    {
        var url = new Uri(address);
        return All.FirstOrDefault(site => site.Host == url.Host || new Uri(site.Address).Host == url.Host) is { } site ? site.Address + url.PathAndQuery + url.Fragment : null;
    }

    /// <summary>The paths in the site's own sitemap.</summary>
    public async Task<IReadOnlyList<string>> PagesAsync(HttpClient client) =>
        [.. Regex.Matches(await client.GetStringAsync($"{Address}/sitemap.xml"), "<loc>([^<]+)</loc>").Select(match => new Uri(match.Groups[1].Value).AbsolutePath)];

    /// <summary>
    /// An HTTP client that shows redirects instead of following them. Browsers send every <c>*.localhost</c> name to this
    /// computer, but not every operating system does, so the client does it itself.
    /// </summary>
    public static HttpClient CreateClient() => new(new SocketsHttpHandler
    {
        AllowAutoRedirect = false,
        UseCookies = false,
        ConnectCallback = async (context, stop) =>
        {
            var socket = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
            try
            {
                var host = context.DnsEndPoint.Host;
                await socket.ConnectAsync(host.EndsWith(".localhost", StringComparison.Ordinal) ? "localhost" : host, context.DnsEndPoint.Port, stop);
                return new NetworkStream(socket, ownsSocket: true);
            }
            catch
            {
                socket.Dispose();
                throw;
            }
        },
    })
    { Timeout = TimeSpan.FromSeconds(30) };

    /// <summary>The name that test results show.</summary>
    public override string ToString() => Folder;

    private static Site Read(string file)
    {
        using var settings = JsonDocument.Parse(File.ReadAllText(file));
        var root = settings.RootElement;
        return new(Path.GetFileName(Path.GetDirectoryName(file))!, root.GetProperty("host").GetString()!,
            root.TryGetProperty("ads", out var ads) && ads.GetBoolean(), root.TryGetProperty("redirect", out var redirect) ? redirect.GetString() : null);
    }

    private static string FindRepository()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "config.json")) && Directory.Exists(Path.Combine(folder.FullName, "sites")))
            {
                return folder.FullName;
            }
        }

        throw new DirectoryNotFoundException("Run the tests from a checkout of o0lp-site.");
    }
}
