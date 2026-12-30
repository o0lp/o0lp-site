using NUnit.Framework;
using Softly;
using Softly.NUnit;

public sealed class ExceptionTests : SoftlyNUnitTest
{
    // guide:cart
    public sealed class Cart
    {
        public void Add(string product, int count)
        {
            if (count < 1)
            {
                throw new ArgumentException("The count must be at least 1.", nameof(count));
            }
        }

        public Task PayAsync() => Task.FromException(new InvalidOperationException("The cart is empty."));
    }
    // guide:end

    // guide:check-exceptions
    [Test]
    public void RefusesACountOfZero()
    {
        var cart = new Cart();

        var error = Assertions.Throws<ArgumentException>(() => cart.Add("tea", 0), "adding no tea");

        Assertions.Verify(error?.ParamName).Equals("count", "the parameter at fault");
        Assertions.DoesNotThrow(() => cart.Add("tea", 1), "adding one tea");
    }
    // guide:end

    // guide:check-async-exceptions
    [Test]
    public async Task RefusesToPayForNothing()
    {
        var cart = new Cart();

        await Assertions.ThrowsWithMessageAsync<InvalidOperationException>(cart.PayAsync, "empty", "paying for nothing");
    }
    // guide:end

    [Test]
    public Task ShowsTheReport() => Output.OfFailingTestAsync("check-exceptions", () =>
    {
        var cart = new Cart();
        Assertions.Throws<ArgumentException>(() => cart.Add("tea", 1), "adding no tea");
    });
}
