from checks import verify_paid
from orders import Order


def test_pays_the_order():
    order = Order(42, "open", 0, "EUR", ["tea"])
    verify_paid(order)
