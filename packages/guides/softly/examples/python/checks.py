# guide:own-check
from orders import Order
from softly import verify


def verify_paid(order: Order) -> Order:
    """Checks everything that must be true of a paid order."""
    __tracebackhide__ = True
    name = f"order {order.id}"
    verify(order.status, f"status of {name}").is_equal_to("paid")
    verify(order.total, f"total of {name}").is_greater_than(0)
    verify(order.items, f"items of {name}").is_not_empty()
    return order


# guide:end
