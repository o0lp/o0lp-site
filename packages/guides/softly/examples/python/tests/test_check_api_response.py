import practice
import requests
from softly import verify

HEADERS = {"X-Sandbox-Id": practice.SANDBOX}


def test_returns_the_product():
    response = requests.get(f"{practice.API}/products/999", headers=HEADERS, timeout=20)

    verify(response, "product status").is_success_status()
    verify(response.headers["Content-Type"], "product format").starts_with_text("application/json")
    verify(response.headers, "product caching").has_key("Cache-Control")
