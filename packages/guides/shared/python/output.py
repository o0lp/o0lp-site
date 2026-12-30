"""Compares what a test prints with the text that the guide shows. UPDATE_OUTPUT=1 writes that text instead."""

import os
import re
import subprocess
import sys
from functools import cache
from pathlib import Path

import practice

BUILD = ("GITHUB_", "TF_BUILD", "BUILD_", "SOFTLY_", "PYTEST_")


@cache
def reports_of(folder: Path) -> str:
    """Runs the tests that fail on purpose in a pytest of their own, so that the reports are what a reader gets."""
    # A computer that builds adds its branch and commit to a report. A reader has others.
    variables = {name: value for name, value in os.environ.items() if not name.startswith(BUILD)}
    run = subprocess.run(
        [sys.executable, "-m", "pytest", "tests"],
        cwd=folder, env=variables, capture_output=True, text=True, timeout=120, check=False,
    )
    return run.stdout + run.stderr


def check_failing_test(folder: str, name: str) -> None:
    """The report of the test in tests/test_<name>.py, with underscores for the hyphens."""
    printed = reports_of(Path(folder))
    reports = re.findall(r"BUG REPORT: copy everything below this line =+\n(.*?)\n=+ END OF BUG REPORT", printed, re.DOTALL)
    file = f"tests/test_{name.replace('-', '_')}.py"
    found = [report for report in reports if file in report]
    assert len(found) == 1, f"No single report for {file} in:\n{printed}"
    check(name, found[0])


def check(name: str, text: str) -> None:
    file = Path(os.environ["OUTPUT_DIRECTORY"], f"{name}.txt")
    steady = make_steady(text)
    if os.environ.get("UPDATE_OUTPUT") == "1":
        file.write_text(steady + "\n", encoding="utf-8", newline="\n")
        return
    assert steady == file.read_text(encoding="utf-8").rstrip(), (
        f"{file} is out of date. Run: npm run examples -- --update"
    )


# Of the headers in an answer, only those of the site itself. The network in front of it adds more, and the guide says that they are left out.
OTHER_HEADER = r"(?mi)^< (?!(?:date|cache-control|x-sandbox-id|content-type|content-length):)[\w-]+: .*\n"


def make_steady(text: str) -> str:
    """Replaces what differs on each computer and in each run: folders, the sandbox, times and the number of attempts."""
    text = text.strip().replace(practice.SITE, "https://testersplayground.com/").replace(practice.SANDBOX, "test-1f0c")
    for pattern, steady in (
        (OTHER_HEADER, ""),
        (r"(?mi)^(< date: ).+", r"\1Wed, 30 Dec 2026 09:00:00 GMT"),
        (r"\d{4}-\d\d-\d\d \d\d:\d\d:\d\d UTC", "2026-12-30 09:00:00 UTC"),
        (r"timed out after \d+ ms", "timed out after 500 ms"),
        (r"(< .*, after|returned .* in) \d+ ms", r"\1 12 ms"),
        (r"\d+ attempts", "3 attempts"),
        (r"attempts: \d+", "attempts: 3"),
        (r"(?s)\n## Environment\n.*?(?=\n## |\Z)", "\n## Environment\n\n- **System:** Ubuntu 24.04.5 LTS, x86_64\n- **Runtime:** Python 3.13.18\n- **Culture:** en_US, time zone UTC"),
        (r"packages/guides/\w+/examples/python/", ""),
    ):
        text = re.sub(pattern, steady, text)
    return text.rstrip()
