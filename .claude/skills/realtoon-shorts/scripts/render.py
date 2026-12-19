#!/usr/bin/env python3
"""Render a Short with motion blur and mux its soundtrack (Windows and macOS).

    python <skill>/scripts/render.py <project> <Comp> <master.wav> <out-dir> [--entry src/index.ts] [--concurrency 6]   (use --concurrency 1 without a GPU: software GL tears frames when several tabs render at once)
    python <skill>/scripts/render.py <project> <Comp> --stills 0,120,240 <out-dir>   (check stills, 40% size)

Steps: bundle once (never two bundlers at once: their rspack caches race), render <Comp>Sub (4 sub-frames per frame)
under the GPU lock, average with ffmpeg tmix (180° shutter), mux the master, write a <30 MB share copy for phones,
and delete the big sub-frame file. Expects compositions <Comp> (30 fps) and <Comp>Sub (120 fps) as in the template.
"""
import shutil
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent


def exe(name):
    e = shutil.which(name)
    if not e:
        raise SystemExit(f"{name} not found: run scripts/check_setup.py")
    return e


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def main():
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    proj = Path(sys.argv[1]).resolve()
    comp = sys.argv[2]
    entry = arg("--entry", "src/index.ts")
    npx, ff = exe("npx"), exe("ffmpeg")
    build = proj / "build"
    if build.exists():
        shutil.rmtree(build)
    subprocess.run([npx, "remotion", "bundle", entry, "--out-dir=build"], cwd=proj, check=True)
    lock = [sys.executable, str(SKILL / "scripts" / "gpu_lock.py"), "--"]
    if "--stills" in sys.argv:
        out = Path(sys.argv[-1]).resolve()
        out.mkdir(parents=True, exist_ok=True)
        for f in arg("--stills").split(","):  # one at a time: parallel stills from one bundle are fine, but one GPU
            subprocess.run([*lock, npx, "remotion", "still", "build", comp, str(out / f"f{f}.jpg"), f"--frame={f}", "--scale=0.4", "--gl=angle", "--timeout=240000"], cwd=proj, check=True)
        print("stills in", out)
        return
    master = Path(sys.argv[3]).resolve()
    out = Path(sys.argv[4]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    sub = out / "sub.mp4"
    subprocess.run([*lock, npx, "remotion", "render", "build", f"{comp}Sub", str(sub), "--gl=angle", "--timeout=240000",
                    f"--concurrency={arg('--concurrency', '6')}", "--codec=h264", "--crf=16"], cwd=proj, check=True)
    pic = out / "picture.mp4"
    subprocess.run([ff, "-v", "error", "-y", "-i", str(sub), "-vf", "tmix=frames=4:weights='1 1 1 1',select='eq(mod(n\\,4)\\,3)',setpts=N/30/TB",
                    "-r", "30", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", str(pic)], check=True)
    final = out / f"{comp}.mp4"
    subprocess.run([ff, "-v", "error", "-y", "-i", str(pic), "-i", str(master), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac",
                    "-b:a", "256k", "-shortest", "-movflags", "+faststart", str(final)], check=True)
    share = out / f"{comp}_share.mp4"
    subprocess.run([ff, "-v", "error", "-y", "-i", str(final), "-c:v", "libx264", "-b:v", "3200k", "-maxrate", "3800k", "-bufsize", "7600k",
                    "-preset", "slow", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(share)], check=True)
    sub.unlink(missing_ok=True)
    print("final:", final, f"({final.stat().st_size / 1e6:.0f} MB)\nshare copy:", share, f"({share.stat().st_size / 1e6:.0f} MB)")


if __name__ == "__main__":
    main()
