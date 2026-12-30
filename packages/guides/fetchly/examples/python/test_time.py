import fetchly
import practice
from softly import verify, verify_raises

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


# guide:limit-time
def test_gives_up_on_a_slow_page():
    with verify_raises(fetchly.RequestTimeoutError, message="a page that takes too long"):
        api.get("delay/3000", timeout=0.3)


# guide:end


# guide:check-time
def test_answers_within_two_seconds():
    response = api.get("products/1")

    verify(response).is_ok()
    verify(response.elapsed, "seconds for a product").is_less_than(2)


# guide:end
