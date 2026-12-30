namespace O0lpSites.Suites.Regression.Ui;

/// <summary>
/// The optional account of TDEE Fit. The browser answers in place of the server, so nobody signs in anywhere and the
/// published site keeps no account of a test. <c>tests/accounts.spec.js</c> tests the server itself.
/// </summary>
[Category("Ui")]
public sealed class AccountTests : BrowserTest
{
    private static readonly Site Calculator = Site.Named("tdee-fit");

    private readonly List<string> _ways = [];
    private string? _saved;
    private int _version;
    private bool _ended;

    [Test]
    public async Task Somebody_signs_in_adds_a_second_way_and_signs_out()
    {
        if (!await OpenAccountAsync())
        {
            return;
        }

        await Get("sign-in-google").ClickAsync();
        await ShowsAsync("account-told", "You’re signed in. Your badges now follow you.");
        await Expect(Get("sign-in-google")).ToBeHiddenAsync();
        await Get("sign-in-apple").ClickAsync();
        await ShowsAsync("account-told", "You can now also sign in with Apple.");
        await Expect(Get("account-ways")).ToContainTextAsync("Both open this one account");
        await Get("sign-out").ClickAsync();
        await Expect(Get("sign-out-sure")).ToContainTextAsync("both stay connected");
        await Get("sign-out-sure-no").ClickAsync();
        await Expect(Get("sign-out")).ToBeVisibleAsync();
        await Get("sign-out").ClickAsync();
        await Get("sign-out-sure-yes").ClickAsync();
        await ShowsAsync("account-told", "You’re signed out. Your badges are still here.");
        await Expect(Get("sign-in-google")).ToBeVisibleAsync();
        (_saved ?? "").Contains("\"earned\"").IsTrue("the badges went to the account");
    }

    [Test]
    public async Task Deleting_the_account_asks_first()
    {
        if (!await OpenAccountAsync())
        {
            return;
        }

        await Get("sign-in-apple").ClickAsync();
        await ShowsAsync("account-told", "You’re signed in. Your badges now follow you.");
        await Get("delete-account").ClickAsync();
        await Get("account-sure-no").ClickAsync();
        await Expect(Get("sign-out")).ToBeVisibleAsync();
        (_saved is not null).IsTrue("nothing is deleted before somebody says yes");
        await Get("delete-account").ClickAsync();
        await Get("account-sure-yes").ClickAsync();
        await Expect(Get("account-told")).ToContainTextAsync("are deleted");
        (_saved is null).IsTrue("the account is deleted");
    }

    [Test]
    public async Task A_sign_in_that_ended_by_itself_says_so()
    {
        if (!await OpenAccountAsync())
        {
            return;
        }

        foreach (var answer in new[] { "signed-out-in", "signed-out-close" })
        {
            _ended = false;
            _ways.Clear();
            await OpenAsync(Calculator, "/account");
            await Get("sign-in-apple").ClickAsync();
            await ShowsAsync("account-told", "You’re signed in. Your badges now follow you.");
            _ended = true;
            // It asks at most every ten minutes, so this makes the last time long ago.
            await Page.EvaluateAsync("localStorage.setItem('tdee-account', JSON.stringify({ ...JSON.parse(localStorage.getItem('tdee-account')), at: 0 }))");
            await OpenAsync(Calculator, "/");
            await Expect(Get("signed-out")).ToContainTextAsync("You were signed out.");
            await Get(answer).ClickAsync();
            await Expect(Get("signed-out")).ToHaveCountAsync(0);
        }
    }

    /// <summary>False while accounts are switched off. Then the page says nothing about them, and the server knows none.</summary>
    private async Task<bool> OpenAccountAsync()
    {
        await OpenAsync(Calculator, "/");
        if (await Get("nav-account").CountAsync() == 0)
        {
            await Expect(Page.Locator("body")).Not.ToContainTextAsync("Sign in");
            (await Page.EvaluateAsync<int>("async () => (await fetch('/api/me')).status")).IsEqualTo(404, "an account while accounts are off");
            return false;
        }

        await Page.RouteAsync("**/api/**", AnswerAsync);
        await Get("nav-account").ClickAsync();
        await Expect(Get("sign-in-apple")).ToBeEnabledAsync();
        return true;
    }

    private Task AnswerAsync(IRoute route)
    {
        var url = new Uri(route.Request.Url);
        var at = $"{route.Request.Method} {url.AbsolutePath["/api/".Length..]}";
        switch (at)
        {
            case "GET sign-in/google" or "GET sign-in/apple":
                var way = url.Segments[^1];
                _ways.Add(way);
                var result = url.Query == "?add" ? "added" : "signed-in";
                return route.FulfillAsync(new() { ContentType = "text/html", Body = $"<script>location.replace('/account#{result}-{way}')</script>" });
            case "GET me" or "GET save" when _ended:
                return route.FulfillAsync(new() { Status = 401, Json = new { error = "Sign in first" } });
            case "GET me":
                return route.FulfillAsync(new() { Json = new { id = "test", ways = _ways, version = _version } });
            case "GET save":
                return route.FulfillAsync(new() { Json = new { version = _version, text = _saved } });
            case "PUT save":
                _saved = route.Request.PostData;
                _version++;
                return route.FulfillAsync(new() { Json = new { version = _version } });
            case "DELETE me":
                _saved = null;
                return route.FulfillAsync(new() { Json = new { ok = true } });
            default:
                return route.FulfillAsync(new() { Json = new { ok = true } });
        }
    }
}
