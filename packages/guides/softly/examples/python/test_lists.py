import output
from orders import Order
from softly import verify


# guide:check-lists
def test_sorts_the_products():
    products = ["cup", "spoon", "tea"]

    verify(products, "products").has_count(3)
    verify(products, "products in order").is_equal_to(["cup", "spoon", "tea"])
    verify(products, "products in any order").has_same_items_as(["tea", "cup", "spoon"])
    verify(products, "the two that we need").contains_all(["tea", "cup"])
    verify(products, "products").has_no_duplicates()
    verify(products, "sorted by name").is_in_order()


# guide:end


# guide:check-every-item
def test_checks_every_price():
    prices = [4.50, 12, 0.99]

    verify(prices, "prices").is_not_empty()
    verify(prices, "every price is above zero").all_satisfy(lambda price: price > 0)
    verify(prices, "no price is above 100").none_satisfy(lambda price: price > 100)


# guide:end


# guide:check-each-item
def test_checks_each_order():
    orders = [Order(1, "paid", 10, items=["tea"]), Order(2, "paid", 5, items=["cup"])]

    for order in orders:
        verify(order.total, f"total of order {order.id}").is_greater_than(0)
        verify(order.items, f"items of order {order.id}").is_not_empty()


# guide:end


# guide:check-dictionary
def test_counts_the_stock():
    stock = {"tea": 12, "cup": 3}

    verify(stock, "stock").has_key("tea")
    verify(stock, "cups in stock").has_entry("cup", 3)
    verify(stock, "stock").does_not_have_key("spoon")


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "check-lists")
