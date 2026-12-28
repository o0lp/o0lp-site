namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The contact form. The answers of the server are made up here, so no test ever mails anything.</summary>
[Category("Ui")]
public sealed class ContactTests : BrowserTest
{
    [Test]
    public async Task A_visitor_reports_a_bug()
    {
        var sent = await AnswerAsync(200, "{\"sent\":true}");
        await OpenAsync(Site.Named("home"), "/contact");
        await Get("contact-about").SelectOptionAsync("softly");
        await Get("contact-kind").SelectOptionAsync("bug");
        await Expect(Get("contact-hint")).ToContainTextAsync("what did you expect instead");
        await Expect(Get("contact-details")).ToHaveValueAsync(new Regex("Browser: .+\nScreen: "));
        await Get("contact-example-open").ClickAsync();
        await Expect(Get("contact-example")).ToContainTextAsync("One problem per report is best.");
        await Get("contact-message").FillAsync("It stops.");
        await Get("contact-steps").FillAsync("Run it.");
        await Get("contact-often").SelectOptionAsync("Every time");
        await Get("contact-details").FillAsync("Windows");
        await Get("contact-email").FillAsync("ada@example.com");
        await Get("contact-send").ClickAsync();
        await ShowsAsync("contact-sent-text", "Thank you. If it needs an answer, it goes to ada@example.com.");

        using var message = JsonDocument.Parse(sent.Single());
        var values = message.RootElement.EnumerateObject().Select(field => $"{field.Name}={field.Value.GetString()}");
        values.HasSameItemsAs(["about=Softly", "kind=bug", "message=Problem: It stops.\n\nSteps: Run it.\n\nHow often: Every time\n\nDevice: Windows", "email=ada@example.com", "homepage="], "what the form sends");
        await Expect(Get("contact-form")).ToBeHiddenAsync();
    }

    [Test]
    public async Task A_visitor_offers_to_buy_an_app()
    {
        var sent = await AnswerAsync(200, "{\"sent\":true}");
        await OpenAsync(Site.Named("home"), "/contact");
        await Get("contact-about").SelectOptionAsync("softly");
        await Get("contact-kind").SelectOptionAsync("buy");
        await Expect(Get("contact-hint")).ToContainTextAsync("your company and its website");
        await Expect(Get("contact-github")).ToBeHiddenAsync();
        await Get("contact-message").FillAsync("I would like to buy it.");
        await Get("contact-send").ClickAsync();
        await Expect(Get("contact-sent")).ToBeVisibleAsync();
        sent.Single().ContainsText("\"kind\":\"buy\"", "message");
    }

    [Test]
    public async Task A_message_that_is_refused_stays_in_the_form()
    {
        await AnswerAsync(429, "{\"error\":\"Try again in a minute.\"}");
        await OpenAsync(Site.Named("home"), "/contact");
        await Get("contact-message").FillAsync("Hello");
        await Get("contact-send").ClickAsync();
        await ShowsAsync("contact-problem", "Try again in a minute. Your text is still here.");
        await Expect(Get("contact-message")).ToHaveValueAsync("Hello");
    }

    [Test]
    public async Task An_empty_message_is_not_sent()
    {
        var sent = await AnswerAsync(200, "{\"sent\":true}");
        await OpenAsync(Site.Named("home"), "/contact");
        await Get("contact-send").ClickAsync();
        await Expect(Get("contact-message")).ToBeFocusedAsync();
        sent.IsEmpty("messages");
    }

    [Test]
    public async Task The_field_for_robots_is_passed_on()
    {
        var sent = await AnswerAsync(200, "{\"sent\":true}");
        await OpenAsync(Site.Named("home"), "/contact");
        await Get("contact-message").FillAsync("Buy now");
        await Get("contact-trap").FillAsync("https://spam.example");
        await Get("contact-send").ClickAsync();
        await Expect(Get("contact-sent")).ToBeVisibleAsync();
        sent.Single().ContainsText("\"homepage\":\"https://spam.example\"", "message");
    }

    /// <summary>Answers instead of the server, and returns what the form sends.</summary>
    private async Task<IReadOnlyCollection<string>> AnswerAsync(int status, string body)
    {
        var sent = new System.Collections.Concurrent.ConcurrentQueue<string>();
        await Page.RouteAsync("**/api/contact", route =>
        {
            sent.Enqueue(route.Request.PostData ?? "");
            return route.FulfillAsync(new() { Status = status, ContentType = "application/json", Body = body });
        });
        return sent;
    }
}
