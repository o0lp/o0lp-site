from pathlib import Path

import pytest
from softly import SoftlyError, configure, soft_scope, verify


# guide:keep-evidence
# conftest.py
class Page:
    """What the test saw last. Set it before you check it."""

    body = ""


@pytest.fixture
def page(tmp_path):
    page = Page()

    def save_body(failure):
        file = tmp_path / f"body-{len(list(tmp_path.iterdir())) + 1}.txt"
        file.write_text(page.body, encoding="utf-8")
        print(f"The page is saved in {file}")

    before = configure(on_failure=save_body)
    yield page
    configure(on_failure=before.on_failure)


# guide:end


# guide:use-evidence
def test_shows_the_total(page):
    page.body = "<h1>Order 42</h1><p>Total: 10 EUR</p>"

    verify(page.body, "order page").contains_text("Total: 10 EUR")


# guide:end


def test_saves_the_body_of_a_failure(page, tmp_path: Path):
    page.body = "nothing"
    with pytest.raises(SoftlyError), soft_scope():
        verify(page.body).contains_text("Total")
    assert [file.read_text() for file in tmp_path.iterdir()] == ["nothing"]
