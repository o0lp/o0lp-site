import fetchly
import practice
from softly import verify

api = fetchly.Client(practice.API, headers={"X-Sandbox-Id": practice.SANDBOX})

# guide:send-files
import hashlib


def test_receives_the_file_as_it_was():
    sent = b"Tea, 2 boxes"

    uploaded = api.post(
        "uploads",
        form={"title": "Delivery note"},
        files={"file": fetchly.File("note.txt", sent, "text/plain")},
    ).ensure_success()

    file = uploaded.json()["files"][0]
    verify(file["name"]).is_equal_to("note.txt")
    verify(file["type"]).is_equal_to("text/plain")
    checksum = hashlib.sha256(sent).hexdigest()
    verify(file["sha256"], "checksum of the content").is_equal_to(checksum)


# guide:end


# guide:download-file
def test_downloads_the_notes():
    downloaded = api.get("downloads/notes.txt")

    verify(downloaded).is_ok()
    verify(downloaded.headers["Content-Disposition"]).contains_text("notes.txt")
    verify(downloaded.body, "content of the file").is_equal_to(
        b"These notes came from a practice download.\n"
    )


# guide:end
