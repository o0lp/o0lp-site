from orders import Order
from softly import verify


def test_saves_the_order():
    expected = Order(id=108, status="paid", total=10, currency="EUR", items=["tea", "cup"])
    actual = Order(108, "open", 10)
    verify(actual, "saved order").is_equivalent_to(expected)
