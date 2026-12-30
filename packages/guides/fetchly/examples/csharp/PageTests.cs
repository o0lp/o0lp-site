using System.Globalization;
using Fetchly;
using Fetchly.Extensions;
using NUnit.Framework;
using Softly.Extensions;
using Softly.NUnit;

public sealed class PageTests : SoftlyNUnitTest
{
    // guide:read-pages
    public sealed record Employee(int Id);
    public sealed record EmployeePage(Employee[] Items, int Pages);

    [Test]
    public async Task ListsEveryEmployeeOnce()
    {
        var ids = new List<int>();
        var pages = 1;
        for (var page = 1; page <= pages; page++)
        {
            Assert.That(page, Is.LessThan(50), "The list never ends.");
            using var result = await new ServiceRequest { BaseUrl = Practice.Api, Route = "employees" }
                .WithHeader("X-Sandbox-Id", Practice.Sandbox)
                .WithQuery("limit", "40")
                .WithQuery("page", page.ToString(CultureInfo.InvariantCulture))
                .ExecuteAsync<EmployeePage>();
            result.Response.EnsureSuccess();
            ids.AddRange(result.Data!.Items.Select(employee => employee.Id));
            pages = result.Data.Pages;
        }

        ids.HasCount(100, "employees");
        ids.HasNoDuplicates("employee numbers");
        ids.IsInOrder("employee numbers");
    }
    // guide:end
}
