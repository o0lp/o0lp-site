import output
from orders import Order
from softly import verify


def save() -> Order:
    return Order(108, "paid", 10)


# guide:compare-objects
def test_saves_the_order():
    expected = Order(id=108, status="paid", total=10, currency="EUR", items=["tea", "cup"])

    actual = save()

    verify(actual, "saved order").is_equivalent_to(expected)


# guide:end


# guide:compare-ignoring
def test_saves_everything_but_the_number():
    expected = Order(id=0, status="paid", total=10, currency="EUR", items=["tea", "cup"])

    verify(save(), "saved order").is_equivalent_to(expected, ignore_members=["id"])


# guide:end


# guide:compare-part
def test_saves_the_parts():
    actual = save()

    part = {"status": actual.status, "total": actual.total}
    verify(part, "status and total").is_equivalent_to({"status": "paid", "total": 10})


# guide:end


# guide:compare-same
def test_keeps_one_basket():
    basket: list[str] = []
    again = basket

    verify(again, "the same basket").is_same_as(basket)


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "compare-objects")
