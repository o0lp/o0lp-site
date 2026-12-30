using System.Security.Cryptography;
using System.Text;
using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class FileTests : SoftlyNUnitTest
{
    // guide:send-files
    public sealed record ReceivedFile(string Name, string Type, int Size, string Sha256);
    public sealed record Upload(ReceivedFile[] Files);

    [Test]
    public async Task ReceivesTheFileAsItWas()
    {
        var sent = Encoding.UTF8.GetBytes("Tea, 2 boxes");

        using var uploaded = await new ServiceRequest { BaseUrl = Practice.Api, Route = "uploads", Method = HttpMethod.Post }
            .WithFormField("title", "Delivery note")
            .WithFile("file", "note.txt", sent, "text/plain")
            .ExecuteAsync<Upload>();
        uploaded.Response.EnsureSuccess();

        var file = uploaded.Data!.Files.Single();
        file.Name.IsEqualTo("note.txt");
        file.Type.IsEqualTo("text/plain");
        file.Sha256.IsEqualTo(Convert.ToHexStringLower(SHA256.HashData(sent)), "checksum of the content");
    }
    // guide:end

    // guide:download-file
    [Test]
    public async Task DownloadsTheNotes()
    {
        using var downloaded = await new ServiceRequest { BaseUrl = Practice.Api, Route = "downloads/notes.txt" }.ExecuteAsync();

        downloaded.HttpStatusCode.IsOk();
        downloaded.GetHeader("Content-Disposition").ContainsText("notes.txt");
        downloaded.ReadBytes().SequenceEquals("These notes came from a practice download.\n"u8.ToArray(), "content of the file");
    }
    // guide:end
}
