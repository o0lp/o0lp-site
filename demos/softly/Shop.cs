using System.Net.Http.Json;

// Reads a product from the free API of the practice site.
public sealed record Product(string Name, decimal Price, int Stock, string Category);

public static class Shop
{
    private static readonly HttpClient Client = new() { BaseAddress = new("https://practice-automation.o0lp.com/api/") };

    static Shop() => Client.DefaultRequestHeaders.Add("X-Sandbox-Id", "softly-demo");

    public static async Task<Product> ProductAsync(int id) => (await Client.GetFromJsonAsync<Product>($"products/{id}"))!;
}
