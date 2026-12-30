import os

import practice
import pytest
from selenium import webdriver


@pytest.fixture
def driver():
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    if chrome := os.environ.get("CHROMIUM_PATH"):
        options.binary_location = chrome
    folder = os.environ.get("CHROMEWEBDRIVER")
    service = webdriver.ChromeService(os.path.join(folder, "chromedriver")) if folder else None
    with webdriver.Chrome(options=options, service=service) as driver:
        yield driver


# guide:selenium
from selenium.common import StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.support.wait import WebDriverWait
from softly import verify


def test_shows_the_new_message(driver):
    driver.get(f"{practice.SITE}practice/dynamic-loading")

    # NoSuchElementException is ignored by itself.
    wait = WebDriverWait(
        driver, timeout=10, poll_frequency=0.1, ignored_exceptions=[StaleElementReferenceException]
    )

    # The page says when its buttons work. This one adds a message after two seconds.
    wait.until(lambda browser: browser.find_element(By.CSS_SELECTOR, "html[data-ready]"))
    driver.find_element(By.CSS_SELECTOR, "[data-testid='add-new']").click()

    def visible_message(browser):
        element = browser.find_element(By.CSS_SELECTOR, "[data-testid='new-message']")
        return element if element.is_displayed() else None

    message = wait.until(visible_message, "The message did not appear.")

    verify(message.text).contains_text("just added")


# guide:end


# guide:implicit-wait
def test_turns_the_implicit_wait_off(driver):
    driver.implicitly_wait(5)

    before = driver.timeouts.implicit_wait
    driver.implicitly_wait(0)
    try:
        driver.get(f"{practice.SITE}practice/dynamic-loading")
        WebDriverWait(driver, timeout=10, poll_frequency=0.1).until(
            lambda browser: browser.find_element(By.CSS_SELECTOR, "html[data-ready]")
        )
    finally:
        driver.implicitly_wait(before)

    # The old setting is back.
    verify(driver.timeouts.implicit_wait).is_equal_to(5)


# guide:end
