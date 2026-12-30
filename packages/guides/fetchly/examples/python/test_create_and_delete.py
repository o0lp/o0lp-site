# guide:create-and-delete
import fetchly
import practice
from softly import verify

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


def test_creates_reads_and_deletes_a_todo():
    # Create
    created = api.post("todos", json={"title": "Buy tea", "priority": "high"}).ensure_success()
    todo = created.json()
    verify(created).is_created()
    verify(todo["status"]).is_equal_to("todo")

    # Read
    read = api.get("todos/{id}", path={"id": todo["id"]})
    verify(read.json(), "the todo that was read").is_equivalent_to(todo)

    # Delete
    deleted = api.delete("todos/{id}", path={"id": todo["id"]})
    verify(deleted).is_no_content()

    # It is gone
    gone = api.get("todos/{id}", path={"id": todo["id"]})
    verify(gone).is_not_found()


# guide:end
