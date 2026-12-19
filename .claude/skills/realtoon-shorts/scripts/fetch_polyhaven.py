#!/usr/bin/env python3
"""Download the CC0 Poly Haven assets a project lists in src/real/assets.json into public/ph/ (Windows and macOS).

    python <skill>/scripts/fetch_polyhaven.py <project-folder> [--list]

assets.json: {"textures": [...], "models": [...], "hdri": "urban_street_01"} with Poly Haven asset ids.
Textures: 1k JPG (diffuse, normal GL, roughness). Models: 1k glTF with their .bin and textures. HDRI: 1k .hdr.
--list prints the matching ids of the whole Poly Haven catalog for a keyword list instead (to pick new assets):
    python fetch_polyhaven.py <project> --list "chair|stool|plant"
Skips files already present. Everything on Poly Haven is CC0 (no attribution needed); a LICENSE.txt is written.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

API = "https://api.polyhaven.com"
HEADERS = {"User-Agent": "realtoon-shorts-asset-fetch/1.0"}


def get_json(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as r:
        return json.load(r)


def download(url, dst: Path):
    if dst.exists() and dst.stat().st_size > 0:
        return 0
    dst.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=180) as r:
        data = r.read()
    dst.write_bytes(data)
    return len(data)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    proj = Path(sys.argv[1])
    if "--list" in sys.argv:
        pat = sys.argv[sys.argv.index("--list") + 1] if len(sys.argv) > sys.argv.index("--list") + 1 else "."
        for kind in ("textures", "models", "hdris"):
            ids = sorted(k for k in get_json(f"{API}/assets?t={kind}") if re.search(pat, k))
            print(f"{kind} ({len(ids)}): {' '.join(ids)}\n")
        return
    lst = json.loads((proj / "src/real/assets.json").read_text(encoding="utf8"))
    out = proj / "public/ph"
    total = 0
    for t in lst.get("textures", []):
        f = get_json(f"{API}/files/{t}")
        for m, k in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
            x = f.get(m, {}).get("1k", {}).get("jpg")
            if not x:
                raise SystemExit(f"texture {t}: no 1k {m} map (pick another id)")
            total += download(x["url"], out / "tex" / f"{t}_{k}.jpg")
        print("texture", t)
    for m in lst.get("models", []):
        g = get_json(f"{API}/files/{m}").get("gltf", {}).get("1k", {}).get("gltf")
        if not g:
            raise SystemExit(f"model {m}: no 1k glTF (pick another id)")
        base = out / "models" / m
        total += download(g["url"], base / Path(g["url"]).name)
        for rel, v in g.get("include", {}).items():
            total += download(v["url"], base / rel)
        print("model", m)
    h = lst.get("hdri")
    if h:
        x = get_json(f"{API}/files/{h}")["hdri"]["1k"]["hdr"]
        total += download(x["url"], out / "hdri" / f"{h}_1k.hdr")
        print("hdri", h)
    (out / "LICENSE.txt").write_text("All files in this folder are from Poly Haven (https://polyhaven.com), released under CC0 1.0 "
                                     "(public domain). No attribution is required.\n", encoding="utf8")
    print(f"done: {total / 1e6:.1f} MB downloaded into {out}")


if __name__ == "__main__":
    main()
