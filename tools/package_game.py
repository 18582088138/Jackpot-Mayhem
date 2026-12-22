"""Package both offline entry points and their local runtime assets."""
from html.parser import HTMLParser
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]

class RuntimeFiles(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = {"index.html", "atlas.html", "dist/THREE-LICENSE.txt"}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        path = attrs.get("src") if tag in ("script", "img") else attrs.get("href") if tag == "link" else None
        if path:
            self.paths.add(path)

if __name__ == "__main__":
    runtime = RuntimeFiles()
    for entry in ("index.html", "atlas.html"):
        runtime.feed((ROOT / entry).read_text(encoding="utf-8"))
    archive = ROOT / "release/Jackpot-Survivors-web.zip"
    archive.parent.mkdir(exist_ok=True)
    with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as package:
        for name in sorted(runtime.paths):
            package.write(ROOT / name, name)
    print(archive, archive.stat().st_size, "bytes")

