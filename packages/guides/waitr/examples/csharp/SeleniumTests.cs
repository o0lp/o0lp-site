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
    public void ShowsTheNewMessage()
    {
        using var driver = Open();
        driver.Navigate().GoToUrl($"{Practice.Site}practice/dynamic-loading");

        var wait = SeleniumWait.Create(driver, TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(100));
        wait.IgnoreExceptionTypes(typeof(NoSuchElementException), typeof(StaleElementReferenceException));
        wait.Message = "The message did not appear.";

        // The page says when its buttons work. This one adds a message after two seconds.
        wait.Until(browser => browser.FindElement(By.CssSelector("html[data-ready]")));
        driver.FindElement(By.CssSelector("[data-testid='add-new']")).Click();

        var message = wait.Until(browser =>
        {
            var element = browser.FindElement(By.CssSelector("[data-testid='new-message']"));
            return element.Displayed ? element : null;
        });

        message!.Text.ContainsText("just added");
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
            driver.Navigate().GoToUrl($"{Practice.Site}practice/dynamic-loading");
            var wait = SeleniumWait.Create(driver, TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(100));
            wait.IgnoreExceptionTypes(typeof(NoSuchElementException));
            wait.Until(browser => browser.FindElement(By.CssSelector("html[data-ready]")));
        }

        // The old setting is back.
        driver.Manage().Timeouts().ImplicitWait.IsEqualTo(TimeSpan.FromSeconds(5));
    }
    // guide:end
}
