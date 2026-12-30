import subprocess
import sys

# guide:share-defaults
# conftest.py
import pytest
from softly import configure, step

configure(max_detail_length=2000)


@pytest.fixture(autouse=True)
def shop():
    step("Open the shop")
    # guide:end


def test_checks_outside_a_test_raise():
    code = "from softly import verify; verify(1).is_equal_to(2)"
    run = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=False)
    assert run.returncode == 1 and "SoftlyError" in run.stderr
