import output
from checks import verify_paid
from orders import Order
from softly import verify


# guide:use-own-check
def test_pays_the_order():
    order = Order(42, "paid", 10, "EUR", ["tea"])

    verify_paid(order)
    verify(order.currency).is_equal_to("EUR")


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "own-checks")
