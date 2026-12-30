using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

// guide:sign-in
public sealed record Login(string AccessToken);

public abstract class SignedInTests : SoftlyNUnitTest
{
    private static readonly Lazy<Task<string>> Token = new(SignInAsync);

    /// <summary>A request that is signed in as the test user.</summary>
    protected static async Task<ServiceRequest> SignedInAsync(string route) =>
        new ServiceRequest { BaseUrl = Practice.Api, Route = route }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithBearerToken(await Token.Value);

    private static async Task<string> SignInAsync()
    {
        using var login = await new ServiceRequest { BaseUrl = Practice.Api, Route = "auth/login", Method = HttpMethod.Post }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithJsonBody(new { username = "standard", password = Environment.GetEnvironmentVariable("PRACTICE_PASSWORD") })
            .ExecuteAsync<Login>();
        login.Response.EnsureSuccess();
        return login.Data!.AccessToken;
    }
}
// guide:end

[SetUpFixture]
public sealed class Password
{
    [OneTimeSetUp]
    public void Set() => Environment.SetEnvironmentVariable("PRACTICE_PASSWORD", "Practice123!");
}

// guide:use-sign-in
public sealed record User(string Username, string Name);

public sealed class ProfileTests : SignedInTests
{
    [Test]
    public async Task ShowsMyName()
    {
        using var me = await (await SignedInAsync("auth/me")).ExecuteAsync<User>();

        me.Response.HttpStatusCode.IsOk();
        me.Data.IsEquivalentTo(new User("standard", "Sam Standard"), "the user who is signed in");
    }

    [Test]
    public async Task NeedsASignIn()
    {
        using var me = await new ServiceRequest { BaseUrl = Practice.Api, Route = "auth/me" }.ExecuteAsync();

        me.HttpStatusCode.IsUnauthorized();
    }
}
// guide:end
