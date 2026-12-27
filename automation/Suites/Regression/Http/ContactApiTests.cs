using System.Text;

namespace O0lpSites.Suites.Regression.Http;

/// <summary>What the contact form's address refuses. These also run on the live site, so nothing here may send a message.</summary>
[Category("Http")]
public sealed class ContactApiTests : SiteTest
{
    // Status 503 on the live site means that the secret with the mail address is missing.
    [TestCase("{\"message\":\" \"}", "application/json", HttpStatusCode.UnprocessableEntity)]
    [TestCase("{\"message\":\"Hello\",\"email\":\"nobody\"}", "application/json", HttpStatusCode.UnprocessableEntity)]
    [TestCase("{", "application/json", HttpStatusCode.BadRequest)]
    [TestCase("message=Hello", "application/x-www-form-urlencoded", HttpStatusCode.UnsupportedMediaType)]
    public async Task A_wrong_message_is_refused_with_a_reason(string body, string type, HttpStatusCode status)
    {
        using var content = new StringContent(body, Encoding.UTF8, type);
        using var response = await Http.PostAsync(Site.Named("home").Address + "/api/contact", content);
        response.StatusCode.IsEqualTo(status, "status");
        (await response.Content.ReadAsStringAsync()).ContainsText("\"error\":", "answer");
    }

    [Test]
    public async Task It_only_takes_messages()
    {
        await RequestAsync(Site.Named("home"), "/api/contact", HttpStatusCode.MethodNotAllowed);
        await RequestAsync(Site.Named("home"), "/api/no-such-address", HttpStatusCode.NotFound);
    }
}
