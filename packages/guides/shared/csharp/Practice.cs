// guide:practice
/// <summary>Testers Playground, a free site and API that is made for trying out tests.</summary>
public static class Practice
{
    /// <summary>The address of the site. Set PRACTICE_URL to test another copy of it.</summary>
    public static string Site { get; } = Environment.GetEnvironmentVariable("PRACTICE_URL") ?? "https://testersplayground.com/";

    public static string Api { get; } = $"{Site}api/";

    /// <summary>Goes into the header X-Sandbox-Id. This run then has data of its own, which nobody else can change.</summary>
    public static string Sandbox { get; } = $"test-{Guid.NewGuid():N}";
}
// guide:end
