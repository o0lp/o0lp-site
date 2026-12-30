using Softly.Extensions;
using Softly.NUnit;

public class ProductTests : SoftlyNUnitTest
{
    [Test]
    public async Task BagIsRight()
    {
        var bag = await Shop.ProductAsync(1);

        bag.Name.IsEqualTo("Canvas Backpack");
        bag.Price.IsEqualTo(49.99m);
        bag.Stock.IsEqualTo(30);
        bag.Category.IsEqualTo("Travel");
    }
}
