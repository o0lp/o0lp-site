using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

// guide:sign-in
public sealed record Login(string Token);

public abstract class SignedInTests : SoftlyNUnitTest
{
    private static readonly Lazy<Task<string>> Token = new(SignInAsync);

    /// <summary>A request that is signed in as the test user.</summary>
    protected static async Task<ServiceRequest> SignedInAsync(string route) =>
        new ServiceRequest { BaseUrl = Shop.Url, Route = route }.WithBearerToken(await Token.Value);

    private static async Task<string> SignInAsync()
    {
        using var login = await new ServiceRequest { BaseUrl = Shop.Url, Route = "login", Method = HttpMethod.Post }
            .WithJsonBody(new { user = "ann", password = Environment.GetEnvironmentVariable("SHOP_PASSWORD") })
            .ExecuteAsync<Login>();
        login.Response.EnsureSuccess();
        return login.Data!.Token;
    }
}
// guide:end

[SetUpFixture]
public sealed class Password
{
    [OneTimeSetUp]
    public void Set() => Environment.SetEnvironmentVariable("SHOP_PASSWORD", "correct");
}

// guide:use-sign-in
public sealed class ProfileTests : SignedInTests
{
    [Test]
    public async Task ShowsMyName()
    {
        using var me = await (await SignedInAsync("me")).ExecuteAsync();

        me.HttpStatusCode.IsOk();
        me.Content.IsJsonEquivalentTo("""{ "name": "ann" }""");
    }

    [Test]
    public async Task NeedsASignIn()
    {
        using var me = await new ServiceRequest { BaseUrl = Shop.Url, Route = "me" }.ExecuteAsync();

        me.HttpStatusCode.IsUnauthorized();
    }
}
// guide:end
