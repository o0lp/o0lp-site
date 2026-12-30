# guide:share-client
# api.py
import fetchly
import practice

# Safe to use from several threads. Each worker of pytest-xdist has its own.
api = fetchly.Client(
    practice.API,
    headers={"Accept": "application/json", "X-Sandbox-Id": practice.SANDBOX},
    timeout=20,
)

# test_products.py
from softly import verify


def test_reads_a_product():
    product = api.get("products/1").json()
    verify(product["name"]).is_equal_to("Canvas Backpack")


def test_lists_products():
    verify(api.get("products")).is_ok()


# guide:end
