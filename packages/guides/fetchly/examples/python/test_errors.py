import fetchly
import practice
import pytest
from softly import verify

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


# guide:check-errors
def test_refuses_a_todo_without_a_title():
    response = api.post("todos", json={"title": ""})

    verify(response).has_status(422)
    problem = response.json()
    verify(problem["title"]).is_equal_to("Validation failed")
    verify(problem["errors"], "fields that are wrong").is_equivalent_to(
        [{"field": "title", "message": "Required."}]
    )


# guide:end


# guide:check-many-errors
@pytest.mark.parametrize(
    ("body", "status"),
    [
        ('{ "title": "" }', 422),
        ('{ "title": "Buy tea", "priority": "huge" }', 422),
        ("{}", 422),
        ('{ "title": ', 400),
    ],
)
def test_refuses_a_bad_todo(body, status):
    response = api.post("todos", body=body)

    verify(response, f"status for {body}").has_status(status)


# guide:end
