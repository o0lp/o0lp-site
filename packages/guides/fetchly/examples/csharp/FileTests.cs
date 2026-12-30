using System.Text;
using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class FileTests : SoftlyNUnitTest
{
    private sealed record Stored(int Id, string Name);

    // guide:send-files
    [Test]
    public async Task KeepsTheFileAsItWas()
    {
        var sent = Encoding.UTF8.GetBytes("Tea, 2 boxes");

        using var uploaded = await new ServiceRequest { BaseUrl = Shop.Url, Route = "files", Method = HttpMethod.Post }
            .WithFormField("title", "Delivery note")
            .WithFile("file", "note.txt", sent, "text/plain")
            .ExecuteAsync<Stored>();
        uploaded.Response.EnsureSuccess();

        using var downloaded = await new ServiceRequest { BaseUrl = Shop.Url, Route = "files/{id}" }
            .WithPathParam("id", uploaded.Data!.Id.ToString())
            .ExecuteAsync();

        downloaded.HttpStatusCode.IsOk();
        downloaded.GetHeader("Content-Disposition").ContainsText("note.txt");
        downloaded.ReadBytes().SequenceEquals(sent, "content of the file");
    }
    // guide:end
}
