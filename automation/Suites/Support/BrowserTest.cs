using Waitr.Playwright;

namespace O0lpSites.Suites.Support;

/// <summary>A test that uses a site in a browser.</summary>
public abstract class BrowserTest : SiteTest
{
    /// <summary>What counts as a control. Links are not in it: the link tests follow every one of them.</summary>
    protected const string Controls = "button, input, select, textarea, summary";

    // Reports each control that is used, by its test id. A click on a label also clicks its field.
    private const string WatchControls = """
        for (const type of ['click', 'input', 'change', 'keydown'])
          window.addEventListener(type, (event) => {
            const id = event.composedPath().find((element) => element.dataset?.testid)?.dataset.testid;
            if (id) window.noteControl?.(`${location.hostname}|${id}`);
          }, { capture: true, passive: true });
        """;

    private static readonly SemaphoreSlim Clipboard = new(1);

    protected IBrowserContext Context { get; private set; } = null!;

    protected IPage Page { get; private set; } = null!;

    /// <summary>Requests that left the sites in this repository. A page may not make any by itself.</summary>
    protected IReadOnlyCollection<string> OutsideRequests => _outside;

    private readonly System.Collections.Concurrent.ConcurrentQueue<string> _outside = new();

    /// <summary>The visitor's time zone. Outside Europe, no page asks about cookies first.</summary>
    protected virtual string TimeZone => "America/New_York";

    [SetUp]
    public async Task OpenBrowserAsync()
    {
        var browser = await SharedBrowser.GetAsync();
        Context = await browser.NewContextAsync(new() { TimezoneId = TimeZone });
        Context.SetDefaultTimeout(10_000);
        await Context.ExposeFunctionAsync("noteControl", (string control) => Evidence.Add("control", control));
        await Context.AddInitScriptAsync(WatchControls);
        await Context.Tracing.StartAsync(new() { Screenshots = true, Snapshots = true });
        Context.Request += (_, request) =>
        {
            if (request.Url.StartsWith("http", StringComparison.Ordinal) && Site.Localize(request.Url) is null)
            {
                _outside.Enqueue(request.Url);
            }
        };
        Page = await Context.NewPageAsync();
    }

    [TearDown]
    public async Task CloseBrowserAsync()
    {
        if (Context is null)
        {
            // The browser didn't start. That error is the one to show.
            return;
        }

        if (Failed)
        {
            var file = Path.Combine(TestContext.CurrentContext.WorkDirectory, "traces", $"{Guid.NewGuid():N}.zip");
            await Context.Tracing.StopAsync(new() { Path = file });
            TestContext.AddTestAttachment(file, "Playwright trace. Open it at https://trace.playwright.dev");
        }

        await Context.CloseAsync();
    }

    /// <summary>Opens a page and waits until its controls respond.</summary>
    protected async Task OpenAsync(Site site, string path = "/", HttpStatusCode expect = HttpStatusCode.OK)
    {
        var response = await Page.GotoAsync(site.Address + path);
        ((HttpStatusCode)(response?.Status ?? 0)).IsEqualTo(expect, $"status of {site.Host}{path}");
        await ReadyAsync();
    }

    /// <summary>Waits for the document with Waitr, and then for the sites' own sign that their scripts have run.</summary>
    protected async Task ReadyAsync()
    {
        await PlaywrightWait.ForPageReadyAsync(Page, TimeSpan.FromSeconds(15));
        await Expect(Page.Locator("html")).ToHaveAttributeAsync("data-ready", "true", new() { Timeout = 15_000 });
    }

    protected ILocator Get(string testId) => Page.GetByTestId(testId);

    /// <summary>Waits until an element shows exactly this text.</summary>
    protected Task ShowsAsync(string testId, string text) => Expect(Get(testId)).ToHaveTextAsync(text);

    /// <summary>Opens a question or another part that is folded away, checks what it shows, and closes it again.</summary>
    protected async Task UnfoldAsync(string summary, string text)
    {
        var details = Page.Locator("details").Filter(new() { Has = Page.GetByTestId(summary) });
        var answer = details.Locator(":scope > :not(summary)").First;
        await Expect(answer).ToBeHiddenAsync();
        await Get(summary).ClickAsync();
        await Expect(answer).ToBeVisibleAsync();
        await Expect(details).ToContainTextAsync(text);
        await Get(summary).PressAsync("Enter");
        await Expect(answer).ToBeHiddenAsync();
    }

    /// <summary>Does something that copies text, and returns what was copied. A browser has one clipboard, so tests take turns.</summary>
    protected async Task<string> CopyAsync(Func<Task> action)
    {
        await Context.GrantPermissionsAsync(["clipboard-read", "clipboard-write"]);
        await Clipboard.WaitAsync();
        try
        {
            await action();
            return await Page.EvaluateAsync<string>("navigator.clipboard.readText()");
        }
        finally
        {
            Clipboard.Release();
        }
    }
}
