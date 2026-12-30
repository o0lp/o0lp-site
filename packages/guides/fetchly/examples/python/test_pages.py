import fetchly
import practice
from softly import verify

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


# guide:read-pages
def test_lists_every_employee_once():
    ids = []
    page = pages = 1
    while page <= pages:
        assert page < 50, "The list never ends."
        result = api.get("employees", query={"limit": 40, "page": page}).ensure_success().json()
        ids += [employee["id"] for employee in result["items"]]
        pages = result["pages"]
        page += 1

    verify(ids, "employees").has_count(100)
    verify(ids, "employee numbers").has_no_duplicates()
    verify(ids, "employee numbers").is_in_order()


# guide:end
