#!/usr/bin/env python3
"""Start a realtoon-shorts project in a folder (Windows and macOS): copy the template, npm install, fetch the CC0 assets.

    python <skill>/scripts/new_project.py <project-folder> [--lang vi|en] [--no-assets] [--no-install]

The folder may already hold the user's files (vo/, a script): template files never overwrite an existing file.
--lang sets VO_LANG in src/inkbeat/core/frame.tsx (vi = Be Vietnam Pro captions, en = Poppins).
"""
import shutil
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
TEMPLATE = SKILL / "templates" / "project"


def run(cmd, cwd):
    exe = shutil.which(cmd[0])  # resolves npm.cmd / npx.cmd on Windows
    if not exe:
        raise SystemExit(f"{cmd[0]} not found: run scripts/check_setup.py")
    print(">", " ".join(cmd))
    subprocess.run([exe, *cmd[1:]], cwd=cwd, check=True)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    dst = Path(sys.argv[1]).resolve()
    lang = sys.argv[sys.argv.index("--lang") + 1] if "--lang" in sys.argv else "vi"
    dst.mkdir(parents=True, exist_ok=True)
    copied = 0
    for src in TEMPLATE.rglob("*"):
        rel = src.relative_to(TEMPLATE)
        if any(p in ("node_modules", "build", ".DS_Store") for p in rel.parts):
            continue
        out = dst / rel
        if src.is_dir():
            out.mkdir(parents=True, exist_ok=True)
        elif not out.exists():
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, out)
            copied += 1
    print(f"copied {copied} template files into {dst}")
    frame = dst / "src/inkbeat/core/frame.tsx"
    s = frame.read_text(encoding="utf8")
    s = s.replace('export const VO_LANG = "en" as', f'export const VO_LANG = "{lang}" as').replace('export const VO_LANG = "vi" as', f'export const VO_LANG = "{lang}" as')
    frame.write_text(s, encoding="utf8")
    print(f"VO_LANG = {lang}")
    if "--no-install" not in sys.argv:
        run(["npm", "ci", "--ignore-scripts"] if (dst / "package-lock.json").exists() else ["npm", "install"], dst)
    if "--no-assets" not in sys.argv:
        subprocess.run([sys.executable, str(SKILL / "scripts" / "fetch_polyhaven.py"), str(dst)], check=True)
    print("\nnext: put the voice-over in vo/, then follow SKILL.md step 3 (word timings)")


if __name__ == "__main__":
    main()
