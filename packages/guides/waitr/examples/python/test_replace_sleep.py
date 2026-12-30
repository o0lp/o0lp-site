# guide:background-job
import threading


class Export:
    def __init__(self):
        self.is_done = False

    def start(self):
        threading.Timer(0.2, self.finish).start()

    def finish(self):
        self.is_done = True


# guide:end

import fetchly
import practice
from softly import verify
from waitr import wait_until


# guide:replace-sleep
def test_finishes_the_export():
    export = Export()
    export.start()

    wait_until(lambda: export.is_done, timeout=10, interval=0.05)


# guide:end


# guide:wait-for-api
api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX}, timeout=5)


def test_finishes_the_report():
    started = api.post("jobs", json={"durationMs": 1000}).ensure_success().json()

    job = wait_until(
        lambda: api.get("jobs/{id}", path={"id": started["id"]}).ensure_success().json(),
        timeout=10,
        until=lambda job: job["status"] == "succeeded",
        description=f"report {started['id']} to finish",
    )

    verify(job["result"]).is_equal_to("Report ready")


# guide:end
