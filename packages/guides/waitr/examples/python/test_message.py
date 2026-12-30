import output
import pytest
from waitr import WaitTimeoutError, wait_until


# guide:clear-message
def wait_for_stock(read_stock):
    try:
        wait_until(
            read_stock,
            timeout=0.5,
            until=lambda count: count >= 5,
            description="at least 5 cups in stock",
        )
    except WaitTimeoutError as error:
        pytest.fail(error.report.to_bug_report())


# guide:end


def test_waits_for_stock():
    wait_for_stock(lambda: 6)


def test_shows_the_report():
    with pytest.raises(WaitTimeoutError) as timeout:
        wait_until(lambda: False, timeout=0.5, description="at least 5 cups in stock")
    output.check("clear-message", str(timeout.value))
    with pytest.raises(pytest.fail.Exception) as failure:
        wait_for_stock(lambda: 3)
    output.check("last-value", str(failure.value))
