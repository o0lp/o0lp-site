import output
import pytest
from carts import Cart
from softly import verify, verify_raises


# guide:check-exceptions
def test_refuses_a_count_of_zero():
    cart = Cart()

    with verify_raises(ValueError, message="adding no tea") as caught:
        cart.add("tea", 0)

    verify(str(caught.exception), "the reason").contains_text("at least 1")
    cart.add("tea", 1)  # A valid call works. An error here ends the test.


# guide:end


# guide:check-async-exceptions
@pytest.mark.asyncio  # From the package pytest-asyncio.
async def test_refuses_to_pay_for_nothing():
    cart = Cart()

    with verify_raises(RuntimeError, "empty", "paying for nothing"):
        await cart.pay()


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "check-exceptions")
