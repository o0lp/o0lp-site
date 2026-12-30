# guide:stub-handler
import json

import fetchly


class StubServer:
    """Answers every request itself, so that a test needs no network."""

    def __init__(self, status, data):
        self.reply = fetchly.Reply(
            status, json.dumps(data).encode(), headers=[("Content-Type", "application/json")]
        )
        self.asked = []

    def __call__(self, request, timeout):
        self.asked.append(request.url)
        return self.reply


# guide:end


from softly import verify


# guide:use-stub
def test_asks_for_the_right_product():
    server = StubServer(200, {"id": 42, "name": "Teapot", "price": 24.5})
    shop = fetchly.Client("https://shop.example", transport=server)

    product = shop.get("products/{id}", path={"id": 42}).json()

    verify(server.asked, "addresses that were asked").is_equal_to(["https://shop.example/products/42"])
    verify(product["name"]).is_equal_to("Teapot")


# guide:end
