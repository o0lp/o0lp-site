public class ProductTests
{
    [Test]
    public async Task BagIsRight()
    {
        var bag = await Shop.ProductAsync(1);

        Assert.That(bag.Name, Is.EqualTo("Canvas Backpack"));
        Assert.That(bag.Price, Is.EqualTo(49.99m));
        Assert.That(bag.Stock, Is.EqualTo(30));
        Assert.That(bag.Category, Is.EqualTo("Travel"));
    }
}
