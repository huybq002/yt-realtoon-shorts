#!/usr/bin/env python3
"""Check (and explain how to install) everything realtoon-shorts needs, on Windows or macOS. Installs nothing itself.

    python scripts/check_setup.py [--aligner]

Needs: Node.js 18+ with npm/npx, ffmpeg + ffprobe, Python 3.9+ with numpy. With --aligner it also checks the
forced-alignment environment (torch, transformers, soundfile) in the venv this skill uses.
"""
import importlib.util
import platform
import shutil
import subprocess
import sys
from pathlib import Path

WIN = platform.system() == "Windows"
MAC = platform.system() == "Darwin"


def ver(cmd):
    exe = shutil.which(cmd[0])
    if not exe:
        return None
    try:
        out = subprocess.run([exe, *cmd[1:]], capture_output=True, text=True, timeout=30)
        return (out.stdout or out.stderr).strip().splitlines()[0]
    except Exception:  # noqa: BLE001
        return None


def aligner_python():
    """the venv the aligner uses: ~/.cache/vo-align/.venv (Scripts/python.exe on Windows)"""
    base = Path.home() / ".cache" / "vo-align" / ".venv"
    return base / ("Scripts/python.exe" if WIN else "bin/python")


def main():
    want_aligner = "--aligner" in sys.argv
    rows = []
    node = ver(["node", "--version"])
    rows.append(("Node.js 18+", node, "winget install OpenJS.NodeJS.LTS" if WIN else "brew install node"))
    npx = ver(["npx", "--version"])
    rows.append(("npx", npx, "(comes with Node.js)"))
    ff = ver(["ffmpeg", "-version"])
    rows.append(("ffmpeg", ff, "winget install Gyan.FFmpeg" if WIN else "brew install ffmpeg"))
    fp = ver(["ffprobe", "-version"])
    rows.append(("ffprobe", fp, "(comes with ffmpeg)"))
    rows.append(("Python 3.9+", platform.python_version() if sys.version_info >= (3, 9) else None, "winget install Python.Python.3.12" if WIN else "brew install python"))
    np_ok = importlib.util.find_spec("numpy") is not None
    rows.append(("numpy", "ok" if np_ok else None, f'"{sys.executable}" -m pip install --user numpy'))
    if want_aligner:
        py = aligner_python()
        ok = py.exists()
        if ok:
            r = subprocess.run([str(py), "-c", "import torch, transformers, soundfile, numpy; print(torch.__version__)"], capture_output=True, text=True)
            ok = r.returncode == 0
        rows.append(("aligner venv (torch, transformers, soundfile)", str(py) if ok else None,
                     f'"{sys.executable}" -m venv "{py.parent.parent}" && "{py}" -m pip install torch transformers soundfile numpy'))
    if not WIN and not MAC:
        print("note: tested on Windows and macOS; Linux works the same with your package manager")
    missing = 0
    for name, got, how in rows:
        print(f"{'OK  ' if got else 'MISS'} {name:46s} {got or 'install: ' + how}")
        missing += 0 if got else 1
    if MAC and not shutil.which("brew"):
        print('\nHomebrew is not installed: see https://brew.sh (the user runs the installer; it asks for their password)')
    print("\nall set" if not missing else f"\n{missing} missing: install them (the user runs installers that need a password), then re-run")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
