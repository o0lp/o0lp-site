from softly import verify
from waitr import try_wait_until


def test_finishes_the_report():
    finished = try_wait_until(lambda: False, timeout=0.2, interval=0.1)
    verify(finished, "the report is finished").is_true()
