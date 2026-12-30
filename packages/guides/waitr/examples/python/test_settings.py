# guide:share-settings
# waits.py
import os

from waitr import wait_until

# A slow computer can be given more time: WAIT_FACTOR=3 pytest
FACTOR = float(os.environ.get("WAIT_FACTOR", "1"))


def wait_short(condition, description):
    """For what the page or program does itself."""
    return wait_until(condition, timeout=5 * FACTOR, interval=0.05, description=description)


def wait_long(condition, description):
    """For work on a server, such as a report or an email."""
    return wait_until(condition, timeout=60 * FACTOR, interval=0.5, description=description)


# guide:end

import time


# guide:use-settings
def test_opens_the_menu():
    opens_at = time.monotonic() + 0.1

    wait_short(lambda: time.monotonic() > opens_at, "the menu to open")


# guide:end
