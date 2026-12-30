using NUnit.Framework;

// guide:create-and-delete
using Fetchly;
using Fetchly.Extensions;
using Softly.Extensions;
using Softly.NUnit;

public sealed class TodoTests : SoftlyNUnitTest
{
    [Test]
    public async Task CreatesReadsAndDeletesATodo()
    {
        // Create
        using var created = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos", Method = HttpMethod.Post }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithJsonBody(new { title = "Buy tea", priority = "high" })
            .ExecuteAsync<Todo>();
        created.Response.EnsureSuccess();
        var id = created.Data!.Id.ToString();
        created.Response.HttpStatusCode.IsCreated();
        created.Data.Status.IsEqualTo("todo");

        // Read
        using var read = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos/{id}" }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithPathParam("id", id)
            .ExecuteAsync<Todo>();
        read.Data.IsEquivalentTo(created.Data, "the todo that was read");

        // Delete
        using var deleted = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos/{id}", Method = HttpMethod.Delete }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithPathParam("id", id)
            .ExecuteAsync();
        deleted.HttpStatusCode.IsNoContent();

        // It is gone
        using var gone = await new ServiceRequest { BaseUrl = Practice.Api, Route = "todos/{id}" }
            .WithHeader("X-Sandbox-Id", Practice.Sandbox)
            .WithPathParam("id", id)
            .ExecuteAsync();
        gone.HttpStatusCode.IsNotFound();
    }
}
// guide:end

// guide:todo
public sealed record Todo(int Id, string Title, string Status, string Priority);
// guide:end
