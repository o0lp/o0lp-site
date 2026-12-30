/// <summary>An order of the example shop.</summary>
// guide:order
public sealed record Order(int Id, string Status, decimal Total, string Currency, string[] Items);
// guide:end
