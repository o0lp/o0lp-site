using System.Net.Http.Json;

// Starts a slow job on the practice site and asks whether it is done.
public static class Reports
{
    private static readonly HttpClient Client = new() { BaseAddress = new("https://testersplayground.com/api/") };

    static Reports() => Client.DefaultRequestHeaders.Add("X-Sandbox-Id", "waitr-demo");

    public static async Task<string> StartAsync(int milliseconds = 2000)
    {
        using var answer = await Client.PostAsJsonAsync("jobs", new { durationMs = milliseconds });
        return (await answer.Content.ReadFromJsonAsync<Job>())!.Id;
    }

    public static async Task<string> StatusAsync(string id) => (await Client.GetFromJsonAsync<Job>("jobs/" + id))!.Status;

    public static async Task<bool> IsReadyAsync(string id) => await StatusAsync(id) == "succeeded";

    private sealed record Job(string Id, string Status);
}
