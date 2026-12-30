import output
from orders import find
from softly import soft_scope, verify


# guide:fail-hard
def test_needs_an_order():
    order = find(42)

    assert order is not None, "order 42 is there"

    verify(order.status).is_equal_to("paid")
    verify(order.total).is_equal_to(10)


# guide:end


# guide:soft-step
def test_shops_in_two_steps():
    with soft_scope():  # find the order
        order = find(42)
        verify(order.status).is_equal_to("paid")
        verify(order.currency).is_equal_to("EUR")

    # Runs only when nothing in the first step failed.
    verify(order.items, "items to send").contains_value("tea")


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "stop-early")
