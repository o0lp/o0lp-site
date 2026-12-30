using NUnit.Framework;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using Softly.Extensions;
using Softly.NUnit;
using Waitr.Selenium;

[Category("Browser")]
public sealed class SeleniumTests : SoftlyNUnitTest
{
    private static ChromeDriver Open()
    {
        var options = new ChromeOptions();
        options.AddArguments("--headless=new", "--no-sandbox");
        if (Environment.GetEnvironmentVariable("CHROMIUM_PATH") is { } chrome) options.BinaryLocation = chrome;
        return Environment.GetEnvironmentVariable("CHROMEWEBDRIVER") is { } driver ? new(driver, options) : new(options);
    }

    // guide:selenium
    [Test]
    public void ShowsTheOrder()
    {
        using var driver = Open();
        driver.Navigate().GoToUrl($"{Shop.Url}page");

        var wait = SeleniumWait.Create(driver, TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(100));
        wait.IgnoreExceptionTypes(typeof(NoSuchElementException), typeof(StaleElementReferenceException));
        wait.Message = "The order did not appear.";

        var order = wait.Until(browser =>
        {
            var element = browser.FindElement(By.Id("order"));
            return element.Displayed ? element : null;
        });

        order!.Text.ContainsText("Order 42");
    }
    // guide:end

    // guide:implicit-wait
    [Test]
    public void TurnsTheImplicitWaitOff()
    {
        using var driver = Open();
        driver.Manage().Timeouts().ImplicitWait = TimeSpan.FromSeconds(5);

        using (SeleniumWait.UseImplicitWait(driver, TimeSpan.Zero))
        {
            driver.Navigate().GoToUrl($"{Shop.Url}page");
            var wait = SeleniumWait.Create(driver, TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(100));
            wait.IgnoreExceptionTypes(typeof(NoSuchElementException));
            wait.Until(browser => browser.FindElement(By.Id("order")));
        }

        // The old setting is back.
        driver.Manage().Timeouts().ImplicitWait.IsEqualTo(TimeSpan.FromSeconds(5));
    }
    // guide:end
}
