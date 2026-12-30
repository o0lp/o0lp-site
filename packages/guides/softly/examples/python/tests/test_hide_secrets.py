import re

import pytest
from softly import configure, verify


@pytest.fixture(autouse=True)
def hide_customer_numbers():
    configure(redact=lambda text: re.sub(r"C-\d{6}", "C-***", text))
    yield
    configure(redact=None)


def test_greets_the_customer():
    page = "Welcome back, C-123456"
    login = '{ "user": "ann", "password": "hunter2" }'
    verify(page, "greeting").starts_with_text("Hello")
    verify(login, "login that was sent").contains_text('"user": "bob"')
