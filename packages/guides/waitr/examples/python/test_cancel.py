import asyncio
import time

import pytest
from waitr import wait_until_async

pytestmark = pytest.mark.asyncio


# guide:cancel
async def test_stops_with_the_test():
    started = time.monotonic()

    async with asyncio.timeout(20):  # For the whole test.
        await wait_until_async(lambda: time.monotonic() - started > 0.3, timeout=60, interval=0.1)


# guide:end


async def test_a_cancel_is_not_a_timeout():
    waiting = asyncio.create_task(wait_until_async(lambda: False, timeout=60, interval=0.02))
    await asyncio.sleep(0.1)
    waiting.cancel()
    with pytest.raises(asyncio.CancelledError):
        await waiting
