"""Run the packaged plugin in a disposable Obsidian desktop profile."""
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import wave
import zipfile

REPO = Path(__file__).resolve().parents[2]
APP = Path(os.environ.get("OBSIDIAN_BIN", "/Applications/Obsidian.app/Contents/MacOS/Obsidian"))
VERSION = json.loads((REPO / "manifest.json").read_text())["version"]


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def write(file, value):
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(json.dumps(value))


def setup(root):
    vault = root / "vault"
    config = vault / ".obsidian"
    plugin = config / "plugins/book-library"
    plugin.mkdir(parents=True)
    archive = REPO / "site/download" / f"book-library-{VERSION}.zip"
    release = archive.parent / VERSION
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    require(f"{digest}  ../{archive.name}" in (release / "SHA256SUMS.txt").read_text().splitlines(), "ZIP checksum")
    with zipfile.ZipFile(archive) as package:
        require(sorted(package.namelist()) == ["main.js", "manifest.json", "styles.css"], "ZIP contents")
        for name in package.namelist():
            data = package.read(name)
            require(data == (release / name).read_bytes(), name)
            (plugin / name).write_bytes(data)
    print(f"Testing {VERSION} SHA-256 {digest}", flush=True)
    write(plugin / "data.json", dict(libraryPath=str(root / "books"), audiobookLibraryPath=str(root / "audio"),
                                     language="de", fetchMetadata=False))
    helper = config / "plugins/release-test"
    write(helper / "manifest.json", dict(id="release-test", name="Release test", version="1.0.0",
          minAppVersion="1.7.2", author="QA", description="Temporary test driver.", isDesktopOnly=True))
    shutil.copyfile(Path(__file__).with_name("driver.cjs"), helper / "main.js")
    write(config / "community-plugins.json", ["book-library", "release-test"])
    write(root / "profile/obsidian.json", {"autoUpdate": False, "vaults": {
        "0abc000000008000": {"path": str(vault), "ts": int(time.time()*1000), "open": True}}})
    for folder in ["home/Library/Application Support", "audio", "empty", "vault/_books"]:
        (root / folder).mkdir(parents=True)
    (root / "home/Library/Application Support/obsidian").symlink_to(root / "profile")
    (root / "home/.config").mkdir()
    (root / "home/.config/obsidian").symlink_to(root / "profile")
    (vault / "_books/Archiv.md").write_text("Personal note")
    for folder, source in zip("ABC", "AAB"):
        target = root / "books" / folder
        target.mkdir(parents=True)
        shutil.copyfile(REPO / "fixtures/library/EPUB" / f"Test Book {source}.epub", target / "Archiv.epub")
    with wave.open(str(root / "audio/01.wav"), "wb") as audio:
        audio.setparams((1, 2, 16000, 16000, "NONE", "uncompressed"))
        audio.writeframes(bytes(32000))


def confirm_fixture(root, process):
    """Only the private Xvfb display of the hosted runner, never the user's screen."""
    window = subprocess.run(
        ["xdotool", "search", "--onlyvisible", "--pid", str(process.pid)],
        text=True, stdout=subprocess.PIPE, check=False).stdout.splitlines()
    for handle in window:
        if subprocess.run(["xdotool", "getwindowpid", handle], text=True, stdout=subprocess.PIPE, check=False).stdout.strip() != str(process.pid):
            continue
        image = root / "dialog.png"
        subprocess.run(["import", "-window", handle, str(image)], check=True)
        tsv = subprocess.check_output(["tesseract", str(image), "stdout", "tsv"], text=True)
        words = [row for row in csv.DictReader(tsv.splitlines(), delimiter="\t", quoting=csv.QUOTE_NONE)
                 if row.get("text")]
        text = " ".join(row["text"] for row in words)
        label = "Trust author and enable plugins"
        if "Do you trust the author of this vault?" not in text or text.count(label) != 1:
            continue
        button = next(row for i, row in enumerate(words)
                      if " ".join(w["text"] for w in words[i:i+5]) == label)
        x = int(button["left"]) + int(button["width"]) // 2
        y = int(button["top"]) + int(button["height"]) // 2
        subprocess.run(["xdotool", "mousemove", "--window", handle, str(x), str(y), "click", "1"], check=True)
        print("Confirmed generated fixture in isolated display", flush=True)
        return True
    return False


def launch(root, phase):
    env = {key: os.environ[key] for key in ("PATH", "TMPDIR", "LANG", "USER", "DISPLAY", "XAUTHORITY") if key in os.environ}
    env.update(HOME=str(root / "home"), CFFIXED_USER_HOME=str(root / "home"),
               BOOK_TEST_VAULT=str(root / "vault"), BOOK_TEST_PHASE=phase, BOOK_TEST_VERSION=VERSION)
    with subprocess.Popen([str(APP), f"--user-data-dir={root / 'profile'}", "--disable-gpu",
                           "--disable-background-networking", "--disable-component-update",
                           "--host-resolver-rules=MAP * ~NOTFOUND"], env=env, cwd=root) as process:
        try:
            result = root / (phase + ".json")
            deadline = time.monotonic() + 90
            progress = root / "step"
            last = ""
            hosted = os.getenv("GITHUB_ACTIONS") == "true" and os.getenv("BOOK_TEST_XVFB") == "1"
            next_check = time.monotonic() + 5
            while not result.exists():
                if hosted and not progress.exists() and time.monotonic() >= next_check:
                    if confirm_fixture(root, process):
                        hosted = False
                    next_check = time.monotonic() + 5
                if progress.exists() and (step := progress.read_text()) != last:
                    print(phase, step, flush=True)
                    last = step
                require(process.poll() is None, "Obsidian exited before " + phase)
                require(time.monotonic() < deadline, "Timeout in " + phase)
                time.sleep(0.25)
            report = json.loads(result.read_text())
            require(report.get("ok"), report.get("error", phase))
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
            time.sleep(2)


def sources(index):
    return {key: [book[field] for field in ("file", "alternateFiles", "markdownPath", "cover")]
            for key, book in json.loads(index.read_text())["entries"].items()}


if __name__ == "__main__":
    require(APP.is_file() and shutil.which("pandoc"), "Obsidian Desktop and Pandoc required")
    with tempfile.TemporaryDirectory(prefix="book-library-") as temp:
        root = Path(temp).resolve()
        setup(root)
        launch(root, "import")
        index = root / "vault/_catalog/.book-library-index.json"
        before = sources(index)
        require(len(before) == 2 and all(b[2] for b in before.values()) and any(b[3] for b in before.values()), "Incomplete import")
        print("Import, duplicates, visible title, audio, fallback, note and index protection passed", flush=True)
        index.rename(index.with_suffix(".saved"))
        launch(root, "recovery")
        require(before == sources(index), "Source, Markdown or cover reference changed on recovery")
        print("Desktop restart and index recovery passed")
