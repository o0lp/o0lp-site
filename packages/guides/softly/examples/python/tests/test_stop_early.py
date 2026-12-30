from softly import verify
from orders import find


def test_needs_an_order():
    order = find(7)
    assert order is not None, "order 7 is there"
    verify(order.status).is_equal_to("paid")
