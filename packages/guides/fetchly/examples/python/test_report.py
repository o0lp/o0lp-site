import fetchly
import output
import practice
import pytest
from softly import add_report_section, verify

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


# guide:report-failure
def test_shows_the_exchange_of_a_failure():
    response = api.get("products/1", headers={"Authorization": "Bearer my-secret-token"})
    add_report_section("Request and response", lambda: response.to_bug_report("200 OK"))

    verify(response).is_ok()
    verify(response.text).contains_text("Canvas Backpack")


# guide:end


def test_shows_the_report():
    response = api.get("products/999", headers={"Authorization": "Bearer my-secret-token"})
    output.check("report-failure", response.to_bug_report("200 OK"))
    with pytest.raises(fetchly.StatusError) as error:
        response.ensure_success()
    output.check("ensure-success", str(error.value))
