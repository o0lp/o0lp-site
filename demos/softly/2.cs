using Softly.Extensions;
using Softly.NUnit;

public class CheckoutTests : SoftlyNUnitTest
{
    [Test]
    public void OrderIsRight()
    {
        var order = Shop.Checkout("tea", "cup", "pot");

        order.Status.IsEqualTo("paid");
        order.Total.IsEqualTo(10);
        order.Items.HasCount(3);
        order.Currency.IsEqualTo("EUR");
    }
}
