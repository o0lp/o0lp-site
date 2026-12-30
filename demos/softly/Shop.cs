// A made-up shop with three mistakes in its order, for the demo.
public sealed record Order(string Status, decimal Total, string[] Items, string Currency);

public static class Shop
{
    public static Order Checkout(params string[] items) => new("paid", 12.5m, items[..^1], "USD");
}
