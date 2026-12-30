/// <summary>The address of the shop in shared/shop.mjs. run-examples.mjs starts it.</summary>
public static class Shop
{
    public static string Url { get; } = Environment.GetEnvironmentVariable("SHOP_URL")
        ?? throw new InvalidOperationException("Start the examples with: npm run examples");
}
