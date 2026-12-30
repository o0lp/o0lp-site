import fetchly
import practice
import pytest
from waitr import WaitTimeoutError, wait_until

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})


# guide:ignore-errors
def test_waits_for_the_service_to_start():
    wait_until(
        lambda: api.get("flaky/payment", query={"failures": 2}).ensure_success(),
        timeout=30,
        interval=0.2,
        description="the payment service to start",
        ignore=(fetchly.StatusError, fetchly.RequestError),
    )


# guide:end


def test_keeps_the_last_error():
    def refuse():
        raise fetchly.RequestError("refused")

    with pytest.raises(WaitTimeoutError) as error:
        wait_until(refuse, timeout=0.3, interval=0.1, ignore=fetchly.RequestError)
    assert isinstance(error.value.__cause__, fetchly.RequestError)
