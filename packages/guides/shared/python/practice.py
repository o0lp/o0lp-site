# guide:practice
"""Testers Playground, a free site and API that is made for trying out tests."""

import os
import uuid

# The address of the site. Set PRACTICE_URL to test another copy of it.
SITE = os.environ.get("PRACTICE_URL", "https://testersplayground.com/")
API = f"{SITE}api"

# Goes into the header X-Sandbox-Id. This run then has data of its own, which nobody else can change.
SANDBOX = f"test-{uuid.uuid4().hex}"
# guide:end
