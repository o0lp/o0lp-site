# guide:sign-in
# conftest.py
import os

import fetchly
import practice
import pytest

SANDBOX = {"X-Sandbox-Id": practice.SANDBOX}


@pytest.fixture(scope="session")
def token():
    """Signs in for the first test that needs it. All others get the same token."""
    api = fetchly.Client(practice.API, headers=SANDBOX)
    user = {"username": "standard", "password": os.environ["PRACTICE_PASSWORD"]}
    return api.post("auth/login", json=user).ensure_success().json()["accessToken"]


@pytest.fixture
def signed_in(token):
    """A client that is signed in as the test user."""
    return fetchly.Client(practice.API, headers={**SANDBOX, "Authorization": f"Bearer {token}"})


# guide:end


# guide:use-sign-in
import fetchly
import practice
from softly import verify


def test_shows_my_name(signed_in):
    me = signed_in.get("auth/me")

    verify(me).is_ok()
    verify(me.json()["username"]).is_equal_to("standard")
    verify(me.json()["name"]).is_equal_to("Sam Standard")


def test_needs_a_sign_in():
    stranger = fetchly.Client(practice.API)

    verify(stranger.get("auth/me")).is_unauthorized()


# guide:end
