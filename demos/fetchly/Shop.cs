using Fetchly;
using Fetchly.Extensions;

/// <summary>Signs in to the shop of the practice site. Its password is public and protects nothing.</summary>
public static class Shop
{
    public const string Api = "https://practice-automation.o0lp.com/api/";

    public static async Task<string> SignInAsync()
    {
        using var result = await new ServiceRequest { Method = HttpMethod.Post, Route = Api + "auth/login" }
            .WithHeader("X-Sandbox-Id", "fetchly-demo")
            .WithJsonBody(new { username = "admin", password = "Practice123!" })
            .ExecuteAsync<Tokens>();
        return result.Data!.AccessToken;
    }

    private sealed record Tokens(string AccessToken);
}
