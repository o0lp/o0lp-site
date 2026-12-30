import output

# guide:wait-for-change
import practice
import requests
from softly import verify
from waitr import try_wait_until

HEADERS = {"X-Sandbox-Id": practice.SANDBOX}


def test_finishes_the_report():
    job = requests.post(
        f"{practice.API}/jobs", json={"durationMs": 1000}, headers=HEADERS, timeout=20
    ).json()

    def is_finished():
        address = f"{practice.API}/jobs/{job['id']}"
        return requests.get(address, headers=HEADERS, timeout=20).json()["status"] == "succeeded"

    finished = try_wait_until(is_finished, timeout=10, interval=0.2)
    verify(finished, "the report is finished").is_true()


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "wait-for-change")
