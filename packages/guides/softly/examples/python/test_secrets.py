import output

# guide:hide-secrets
# conftest.py
import re

from softly import configure


def hide_customer_numbers(text: str) -> str:
    """Customer numbers look like C-123456. They are personal, so no report may show one."""
    return re.sub(r"C-\d{6}", "C-***", text)


configure(redact=hide_customer_numbers)
# guide:end

from softly import verify  # noqa: E402


# guide:use-hidden-secrets
def test_greets_the_customer():
    page = "Welcome back, C-123456"

    verify(page, "greeting").starts_with_text("Welcome")


# guide:end


def test_shows_the_report():
    output.check_failing_test(__file__.rpartition("/")[0], "hide-secrets")
