public class CheckoutTests
{
    [Test]
    public void OrderIsRight()
    {
        var order = Shop.Checkout("tea", "cup", "pot");

        Assert.That(order.Status, Is.EqualTo("paid"));
        Assert.That(order.Total, Is.EqualTo(10));
        Assert.That(order.Items, Has.Length.EqualTo(3));
        Assert.That(order.Currency, Is.EqualTo("EUR"));
    }
}
