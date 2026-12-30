from carts import Cart
from softly import verify_raises


def test_refuses_a_count_of_zero():
    cart = Cart()
    with verify_raises(ValueError, message="adding no tea"):
        cart.add("tea", 1)
