"""Stage tracked public files from the built working tree for GitHub Pages."""
import os
from pathlib import Path
import shutil
import subprocess


ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {
    "_site", "tools", "docs", "worker", "workers", "node_modules", "tests",
    "dev", "private", "secrets", "line-stickers", "社群短片",
}
STATIC = {
    "html", "js", "mjs", "css", "webp", "png", "jpg", "jpeg", "svg", "gif",
    "avif", "ico", "mp3", "wav", "ogg", "mp4", "webm", "woff", "woff2", "glb",
}
# Keep configuration, credentials and project notes out of the published tree.
PUBLIC_FILES = {
    "CNAME", "LICENSE", "ads.txt", "robots.txt", "manifest.webmanifest",
    "build.json", "releases.json", "japan/network.json", "trains/japan/stock.json",
    "live/bus-routes.json", "live/fares.json", "live/freeways.json",
    "live/music/dynamics.json", "live/net.json", "live/timetable.json",
    "live/play/vendor/three-LICENSE.txt", "track/vendor/three.LICENSE.txt",
    "stamps/hand-OFL.txt", "art/rolling-stock/EXTERIORS.md",
}


def is_public(path: str) -> bool:
    """Classify a repository-relative Git path, including deleted files."""
    parts = path.split("/")
    if "\\" in path or any(not p or p.startswith(".") or p.lower() in EXCLUDED for p in parts):
        return False
    return (path in PUBLIC_FILES
            or (len(parts) == 1 and path.startswith("sitemap") and path.endswith(".xml"))
            or (parts[0] in {"art", "stamps"} and parts[-1] == "CREDITS.md")
            or Path(path).suffix.lower()[1:] in STATIC)


def main():
    output = ROOT / "_site"
    output.mkdir()  # Refuse to merge with an old or redirected staging directory.
    tracked = subprocess.check_output(["git", "ls-files", "--stage", "-z"], cwd=ROOT)
    count = 0
    for entry in tracked.split(b"\0"):
        if not entry:
            continue
        meta, name = os.fsdecode(entry).split("\t", 1)
        if not is_public(name):
            continue
        if not meta.startswith(("100644 ", "100755 ")):
            raise SystemExit(f"Not a tracked regular file: {name}")
        source = ROOT
        for part in name.split("/"):
            source /= part
            if source.is_symlink():
                raise SystemExit(f"Refusing symlink: {source}")
        if not source.is_file():
            raise SystemExit(f"Missing public file: {name}")
        target = output / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        count += 1
    if not (output / "index.html").is_file():
        raise SystemExit("Missing homepage in Pages artifact")
    print(f"Staged {count} public files in {output}")


if __name__ == "__main__":
    main()
