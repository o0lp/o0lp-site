import output

# guide:check-api-response
import practice
import requests
from softly import verify

HEADERS = {"X-Sandbox-Id": practice.SANDBOX}


def test_returns_the_backpack():
    response = requests.get(f"{practice.API}/products/1", headers=HEADERS, timeout=20)

    verify(response, "product status").is_success_status()
    verify(response.headers["Content-Type"], "product format").starts_with_text("application/json")
    verify(response.text, "product body").is_json_equivalent_to("""
        {
          "id": 1,
          "version": 1,
          "createdAt": "2026-01-01T09:00:00.000Z",
          "updatedAt": "2026-01-01T09:00:00.000Z",
          "name": "Canvas Backpack",
          "category": "Bags",
          "price": 59.99,
          "stock": 25,
          "rating": 4.6,
          "description": "Water-resistant 20 litre backpack with a padded laptop sleeve."
        }
        """)


# guide:end


# guide:check-some-fields
def test_returns_the_fields_that_matter():
    product = requests.get(f"{practice.API}/products/1", headers=HEADERS, timeout=20).json()

    verify(product["name"]).is_equal_to("Canvas Backpack")
    verify(product["price"]).is_greater_than(0)
    verify(product["stock"]).is_greater_than(0)


# guide:end


# guide:ignore-fields
def test_creates_a_todo():
    response = requests.post(
        f"{practice.API}/todos", json={"title": "Buy tea"}, headers=HEADERS, timeout=20
    )

    expected = {"title": "Buy tea", "status": "todo", "priority": "medium", "dueDate": None, "version": 1}
    verify(response.json(), "the new todo").is_equivalent_to(
        expected, ignore_members=["id", "createdAt", "updatedAt"]
    )


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "check-api-response")
