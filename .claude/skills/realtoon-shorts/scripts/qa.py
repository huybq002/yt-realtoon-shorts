#!/usr/bin/env python3
"""QA of a finished Short (Windows and macOS): pacing, flicker, brightness/contrast, loudness, a 2 fps contact sheet.

    python <skill>/scripts/qa.py <final.mp4> [<picture.mp4>]

Prints each number next to its target (see references/render-and-qa.md). The contact sheet is written next to the video:
look at it muted - does the story read without sound?
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

SKILL = Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    final = Path(sys.argv[1]).resolve()
    pic = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else final
    ff = shutil.which("ffmpeg") or "ffmpeg"
    pj = final.with_name("pacing.json")
    subprocess.run([sys.executable, str(SKILL / "scripts/analyze_pacing.py"), str(pic), "--json", str(pj)], capture_output=True)
    p = json.loads(pj.read_text())
    print(f"beats/min        {p['beats_per_min']:6.1f}   target 50-60 (the sample 50, inkbeat 56 +/- 4)")
    print(f"still frames     {p['frac_still']:6.1%}   target 5-15%")
    print(f"fast frames      {p['frac_fast']:6.1%}   target <= 35%")
    print(f"hard cuts        {p['hard_cuts']:6d}   only on impacts, about 1 per 8 s")
    fl = subprocess.run([sys.executable, str(SKILL / "scripts/flicker.py"), str(pic)], capture_output=True, text=True).stdout.strip().splitlines()
    print("flicker          " + (fl[0] if fl else "?") + "   (spikes on transitions/whips/impacts are fine; any stride = broken render)")
    # pixel lightness over 2 frames per second
    dur = float(subprocess.run([shutil.which("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(pic)], capture_output=True, text=True).stdout or 0)
    Ls = []
    for t in np.arange(0.2, max(0.3, dur - 0.1), 0.5):
        raw = subprocess.run([ff, "-v", "error", "-ss", f"{t:.2f}", "-i", str(pic), "-frames:v", "1", "-vf", "scale=216:384", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
        if raw:
            a = np.frombuffer(raw, np.uint8) / 255.0
            Ls.append(116 * np.cbrt(np.clip(((a + 0.055) / 1.055) ** 2.4, 1e-6, 1)) - 16)
    if Ls:
        L = np.concatenate(Ls)
        print(f"lightness L*     mean {L.mean():.0f}, p5 {np.percentile(L, 5):.0f}, p95 {np.percentile(L, 95):.0f}   target mean 40-52, p5 15-25, p95 <= 90")
    lo = subprocess.run([ff, "-hide_banner", "-i", str(final), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    vals = [ln.strip() for ln in lo.splitlines() if ln.strip().startswith(("I:", "LRA:", "Peak:"))][-3:]
    print("loudness         " + ", ".join(vals) + "   target -14 LUFS, peak <= -1 dBTP")
    sheet = final.with_name("contact_2fps.jpg")
    subprocess.run([ff, "-v", "error", "-y", "-i", str(pic), "-vf", "fps=2,scale=160:-1,tile=14x8", "-frames:v", "1", str(sheet)])
    print("contact sheet   ", sheet)


if __name__ == "__main__":
    main()
