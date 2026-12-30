from softly import verify


def test_sorts_the_products():
    products = ["cup", "tea", "tea"]
    verify(products, "products in order").is_equal_to(["cup", "spoon", "tea"])
    verify(products, "products").has_no_duplicates()
