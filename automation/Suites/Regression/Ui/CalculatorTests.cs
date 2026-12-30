namespace O0lpSites.Suites.Regression.Ui;

/// <summary>The calculator of TDEE Fit. The expected numbers were worked out by hand from the published equation, not copied from the page.</summary>
[Category("Ui")]
public sealed class CalculatorTests : BrowserTest
{
    private static readonly Site Calculator = Site.Named("tdee-fit");

    [SetUp]
    public Task OpenCalculatorAsync() => OpenAsync(Calculator);

    // Resting energy: 10 × kg + 6.25 × cm − 5 × age, and then + 5 for a man or − 161 for a woman. Times the activity level.
    [TestCase("female", "30", "75", "175", "sedentary", "1,533 kcal", "1,839")]
    [TestCase("female", "30", "75", "175", "light", "1,533 kcal", "2,108")]
    [TestCase("male", "40", "91", "180", "moderate", "1,840 kcal", "2,852")]
    [TestCase("male", "18", "60", "170", "active", "1,578 kcal", "2,721")]
    [TestCase("female", "120", "50", "150", "sedentary", "677 kcal", "812")]
    public async Task It_calculates(string sex, string age, string weight, string height, string activity, string resting, string total)
    {
        await FillInAsync(sex, age, weight, height, activity);
        await ShowsAsync("result-tag", "Your estimate");
        await ShowsAsync("resting-value", resting);
        await ShowsAsync("maintenance-value", total);
        await Expect(Get($"level-{activity}").Locator("strong")).ToHaveTextAsync(total);
    }

    [Test]
    public async Task Imperial_units_give_the_same_answer()
    {
        await FillInAsync();
        await Get("units-imperial").CheckAsync();
        await Expect(Get("weight")).ToHaveValueAsync("165.3");
        await Expect(Get("height-ft")).ToHaveValueAsync("5");
        await Expect(Get("height-in")).ToHaveValueAsync("8.9");
        await Expect(Get("height-cm")).ToBeDisabledAsync();

        await Get("height-ft").FillAsync("6");
        await Get("height-in").FillAsync("0");
        await Get("weight").FillAsync("200");
        // 200 lb is 90.72 kg and 6 ft is 182.88 cm: 907.2 + 1,143 − 150 − 161 = 1,739, times 1.55.
        await ShowsAsync("maintenance-value", "2,696");
        await Get("units-metric").CheckAsync();
        await Expect(Get("weight")).ToHaveValueAsync("90.7");
        await Expect(Get("height-cm")).ToHaveValueAsync("182.9");
    }

    [TestCase("age", "17")]
    [TestCase("age", "121")]
    [TestCase("age", "")]
    [TestCase("weight", "0")]
    [TestCase("height-cm", "")]
    public async Task It_refuses_what_it_cannot_use(string field, string value)
    {
        await FillInAsync(calculate: false);
        await Get(field).FillAsync(value);
        await Get("calculate").ClickAsync();
        (await Get(field).EvaluateAsync<bool>("field => field.validity.valid")).IsFalse($"{field} accepts '{value}'");
        await Expect(Get(field)).ToBeFocusedAsync();
        await ShowsAsync("result-tag", "Example");
    }

    [Test]
    public async Task It_needs_the_confirmation()
    {
        await FillInAsync(calculate: false);
        await Get("eligibility").UncheckAsync();
        await Get("calculate").ClickAsync();
        await ShowsAsync("result-tag", "Example");
    }

    [Test]
    public async Task It_explains_measurements_that_make_no_sense()
    {
        await FillInAsync(weight: "1001", calculate: false);
        await Get("calculate").ClickAsync();
        await ShowsAsync("form-error", "Check your height, weight, and selected units.");
        await ShowsAsync("result-tag", "Example");
        await Get("weight").FillAsync("75");
        await Expect(Get("form-error")).ToBeHiddenAsync();
        await ShowsAsync("result-tag", "Your estimate");
    }

    [Test]
    public async Task Clear_removes_every_measurement()
    {
        await FillInAsync();
        await Get("clear").ClickAsync();
        await Expect(Get("clear-status")).ToBeVisibleAsync();
        foreach (var field in new[] { "age", "weight", "height-cm" })
        {
            await Expect(Get(field)).ToHaveValueAsync("");
        }

        await Expect(Get("eligibility")).Not.ToBeCheckedAsync();
        await ShowsAsync("result-tag", "Example");
        await Expect(Get("result-actions")).ToBeHiddenAsync();
    }

    [Test]
    public async Task The_result_can_be_copied_and_printed()
    {
        await FillInAsync();
        var copied = await CopyAsync(async () =>
        {
            await Get("copy-result").ClickAsync();
            await ShowsAsync("copy-status", "Copied");
        });
        copied.ContainsText("TDEE estimate: 2,376 kcal a day (2,138–2,613 kcal if it is 10% off)");
        copied.ContainsText("Age 30, 175 cm, 75 kg, female");

        await Page.EvaluateAsync("window.print = () => { document.body.dataset.printed = 'true'; }");
        await Get("print-result").ClickAsync();
        await Expect(Page.Locator("body")).ToHaveAttributeAsync("data-printed", "true");
    }

    [Test]
    public async Task Measurements_stay_on_the_device()
    {
        var requests = new List<string>();
        Page.Request += (_, request) => requests.Add(request.Url);
        await FillInAsync();
        await ShowsAsync("result-tag", "Your estimate");
        requests.Where(address => address.Contains('?') || address.Contains("/api/")).IsEmpty("addresses with something in them while using the calculator");
        (await Page.EvaluateAsync<string>("[...Object.keys(localStorage), ...Object.keys(sessionStorage)].sort().join()")).IsEqualTo("tdee-badges,tdee-numbers", "stored values");
        // The badges say that something was calculated, and nothing about it.
        (await Page.EvaluateAsync<string>("JSON.parse(localStorage.getItem('tdee-badges')).had.filter((one) => !/^(month|week|year|season|weekday|time|date|calcmonth|part):/.test(one)).join()")).IsEqualTo("did:calculate,did:dashboard", "what the badges keep");
        Page.Url.IsEqualTo($"{Calculator.Address}/", "address");
    }

    [Test]
    public async Task A_theme_is_remembered_and_can_be_undone()
    {
        await Get("theme-button").ClickAsync();
        await Expect(Get("theme-storm")).ToBeCheckedAsync();
        await Get("theme-ocean").CheckAsync();
        await Get("themes-done").ClickAsync();
        await Expect(Get("themes")).ToBeHiddenAsync();
        await OpenAsync(Calculator, "/nutrition");
        await Expect(Page.Locator("html")).ToHaveAttributeAsync("data-theme", "ocean");

        await Get("theme-button").ClickAsync();
        await Expect(Get("theme-ocean")).ToBeCheckedAsync();
        await Get("theme-storm").CheckAsync();
        await Page.Keyboard.PressAsync("Escape");
        await Expect(Get("themes")).ToBeHiddenAsync();
        await OpenAsync(Calculator);
        await Expect(Page.Locator("html")).ToHaveAttributeAsync("data-theme", "storm");
        (await Page.EvaluateAsync<string?>("localStorage.getItem('tdee-theme')")).IsNull("the stored theme");
    }

    [Test]
    public async Task The_chart_agrees_with_the_calculator()
    {
        await FillInAsync("male", "35", "75", "178", "sedentary");
        var total = await Get("maintenance-value").InnerTextAsync();
        await OpenAsync(Calculator, "/tdee-chart");
        await Expect(Get("chart-male").GetByRole(AriaRole.Row, new() { Name = "75 kg" })).ToContainTextAsync(total);
    }

    /// <summary>Calculates, which leads to the dashboard, and comes back. The calculator still has everything then.</summary>
    private async Task FillInAsync(string sex = "female", string age = "30", string weight = "75", string height = "175", string activity = "moderate", bool calculate = true)
    {
        await Get("age").FillAsync(age);
        await Get("weight").FillAsync(weight);
        await Get("height-cm").FillAsync(height);
        await Get($"sex-{sex}").CheckAsync();
        await Get("activity").SelectOptionAsync(activity);
        await Get("eligibility").CheckAsync();
        if (calculate)
        {
            await Get("calculate").ClickAsync();
            await Expect(Get("dash-when")).ToBeVisibleAsync();
            await OpenAsync(Calculator);
        }
    }
}
