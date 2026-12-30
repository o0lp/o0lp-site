import os

import practice

# guide:playwright
from playwright.sync_api import expect, sync_playwright
from softly import verify


def test_shows_the_new_message():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        page = browser.new_page()
        page.goto(f"{practice.SITE}practice/dynamic-loading")
        page.locator("html[data-ready]").wait_for()  # The buttons work now.

        # Each button shows a spinner for two seconds.
        page.get_by_test_id("show-hidden").click()
        page.get_by_test_id("add-new").click()

        # Playwright waits for one element by itself. This waits until every spinner on the page is gone.
        expect(page.locator(".spinner").filter(visible=True)).to_have_count(0, timeout=10_000)

        verify(page.get_by_test_id("new-message").text_content()).contains_text("just added")
        browser.close()


# guide:end
