using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class ErrorTests : SoftlyNUnitTest
{
    // guide:check-errors
    public sealed record FieldError(string Field, string Message);
    public sealed record Problem(string Title, int Status, FieldError[]? Errors);

    [Test]
    public async Task RefusesATodoWithoutATitle()
    {
        using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos", Method = HttpMethod.Post }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithJsonBody(new { title = "" })
            .ExecuteAsync();

        response.HttpStatusCode.IsUnprocessableEntity();
        var problem = response.ReadJson<Problem>();
        problem!.Title.IsEqualTo("Validation failed");
        problem.Errors.IsEquivalentTo(new[] { new FieldError("title", "Required.") }, "fields that are wrong");
    }
    // guide:end

    // guide:check-many-errors
    [TestCase("""{ "title": "" }""", 422)]
    [TestCase("""{ "title": "Buy tea", "priority": "huge" }""", 422)]
    [TestCase("{}", 422)]
    [TestCase("""{ "title": """, 400)]
    public async Task RefusesABadTodo(string body, int status)
    {
        using var response = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos", Method = HttpMethod.Post, Json = body }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .ExecuteAsync();

        ((int)response.HttpStatusCode).IsEqualTo(status, $"status for {body}");
    }
    // guide:end
}
