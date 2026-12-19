"""Word-anchored plan of a Short (realtoon-shorts). The data below is the worked example "Thưởng đuôi chuột" (an original story: the cobra effect, after the real 1902 Hà Nội rat bounty).
Every setup, beat, tag and SFX is anchored to WORDS of the voice-over; re-run after every VO change.

    python plan/plan_story.py vo/example_timings.json src/example/plan.gen.ts     (the worked example)
    python plan/plan_story.py vo/timings.json src/<story>/plan.gen.ts           (your story: copy and edit this file)

PREVIEW_END: plan and render up to this word (the last word = the whole video); the picture ends END_PAD after it.
Camera grammar from the sample analysis: an action in every setup and the camera following it, longer and smoother
moves (0.5-1.3 s), drift that never quite stops, a hard cut allowed on an impact, a stronger key-to-shade contrast.
"""
import json
import sys
from pathlib import Path

import re
import unicodedata

FPS = 30
MOVE_LEAD = 6 / FPS  # camera moves start ~6 frames before their word


def norm(w):
    """NFC, lowercase, keep letters (any script), digits, ' and - (the same as core/captions.tsx norm())"""
    return "".join(ch for ch in unicodedata.normalize("NFC", w).lower() if ch.isalnum() or ch in "'-")


def letters(s):
    return sum(ch.isalnum() for ch in unicodedata.normalize("NFC", s))


def load(p):
    words = []
    for tr in json.loads(Path(p).read_text(encoding="utf8"))["turns"]:
        for w in tr["words"]:
            words.append({"turn": tr["turn"], "w": w["w"], "t": w["t"], "end": w["end"]})
    if not words:
        raise SystemExit(f"no words in {p}")
    return words


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and norm(w["w"]) == norm(word):
            k += 1
            if k == nth:
                return w
    raise SystemExit(f"anchor not found: turn {turn} word {word!r} #{nth}; anchor every beat to a word of YOUR voice-over")


def at(words, a):
    """an anchor (turn, word, nth[, dt]) -> (seconds, the word)"""
    w = find(words, *a[:3])
    return w["t"] + (a[3] if len(a) > 3 else 0.0), w


def label(a):
    s = f"\"{a[1]}\"" + (f" #{a[2]}" if a[2] > 1 else "")
    return s + (f" +{a[3]:.2f}s" if len(a) > 3 else "")


def chunk_count(words):
    """the same 1-2 word rule as makeChunks() in core/captions.tsx"""
    i = n = 0
    while i < len(words):
        w = words[i]["w"]
        nx = words[i + 1]["w"] if i + 1 < len(words) else None
        two = nx is not None and not re.search(r"[.?!,]$", w) and letters(w) <= 4 and letters(nx) <= 5 and letters(w) + letters(nx) <= 9
        i += 2 if two else 1
        n += 1
    return n

PREVIEW_END = (1, "1902.", 1)  # the whole voice-over (the last word); the picture ends END_PAD after it
END_PAD = 0.7
CAPTION_TAIL = 0.3

ACTS = [
    ("A1", (1, "nếu", 1), "day", "a hot, hard-lit Hà Nội afternoon: the bounty and the boom"),
    ("A2", (1, "chuyện", 1), "dusk", "the explanation: the street at dusk, calmer, the banner glows"),
    ("A3", (1, "và", 3), "sepia", "it really happened: the same street as an old photograph, Hà Nội 1902"),
]

SHOTS = [
    # id,  anchor,             lens,        transition in, note
    ("S01", (1, "nếu", 1), "desk", "open", "a ward's folding desk: a stack of 5.000đ notes slams down; a rat climbs the stack and a cage drops over it"),
    ("S02", (1, "thành", 1), "manhole", "cut", "hard cut on the cage's slam: ground level; the manhole cover blows off, rats pour out at the lens"),
    ("S03", (1, "đây", 1), "balcony", "whip", "a rat runs the wires and leaps over Vi's feet on her balcony; the camera rises over a street full of rats"),
    ("S04", (1, "nên", 1), "notice", "cut", "hard cut on the loudspeaker's crackle: the official slaps up the bounty notice; Vi drops a tail in the tray and gets paid"),
    ("S05", (1, "ngày", 1), "tally", "push-through", "day one: Vi tips ten tails into the tray; the tally board behind reads 10"),
    ("S06", (1, "tuần", 1), "queue", "whip", "a week later: the whole street queues with bags and baskets of tails; the board flips to 500"),
    ("S07", (1, "tháng", 1), "heap", "push-through", "a month later: a mountain of tails buries the desk; the board flips to 5.000"),
    ("S08", (1, "tiền", 2), "cashbox", "cut", "the official opens the cash box: empty; a moth flutters out"),
    ("S09", (1, "nhưng", 1), "streetLow", "whip", "yet the rats still run the street, past the lens"),
    ("S10", (1, "và", 2), "ratMacro", "push-through", "macro at rat height: every rat that runs by has no tail"),
    ("S11", (1, "hóa", 1), "alley", "push-through", "the neighbor snips a tail, lets the rat go; it dives into a box and babies tumble out"),
    ("S12", (1, "rồi", 2), "farm", "whip", "behind his house: stacked cages of rats, a hand-painted sign, the neighbor proud"),
    ("S13", (1, "phường", 3), "notice", "cut", "hard cut: the official panics and stamps HỦY over the notice"),
    ("S14", (1, "thế", 1), "farm2", "cut", "the neighbor flings every cage open; the camera rises over a rat tide down the street"),
    ("S15", (1, "chuyện", 1), "banner", "dissolve", "dusk: a banner unrolls across the street: HIỆU ỨNG RẮN HỔ MANG"),
    ("S16", (1, "khi", 1), "tallyClose", "push-through", "the tally spins up and up, then the camera pulls back: rats all over the desk anyway"),
    ("S17", (1, "và", 3), "sepia", "dissolve", "the same street as an old photograph; an enamel sign: HÀ NỘI 1902"),
]

BEATS = [
    # anchor,                 move,        dur,  prm
    ((1, "trả", 1), "PUSH", 0.7, {"frac": 0.1, "note": "ease in as the stack falls"}),
    ((1, "tiền", 1, 0.02), "SHAKE", 0.4, {"note": "the stack slams on the desk"}),
    ((1, "chuột", 1), "PUSH", 0.8, {"frac": 0.2, "note": "follow the rat up the stack"}),
    ((1, "bắt", 1, 0.0), "SHAKE", 0.4, {"note": "the cage slams down"}),
    ((1, "đầy", 1, -0.02), "CRANE_UP", 0.8, {"up": 1.4, "tilt": 0.9, "note": "rise with the flying cover"}),
    ((1, "đây", 1, 0.12), "WHIP", 0.75, {"pan": -22, "note": "pan with the rat along the wires into Vi"}),
    ((1, "phường", 1, -0.05), "CRANE_UP", 1.3, {"to": "streetHigh", "note": "rise over the whole street"}),
    ((1, "hoành", 1, 0.05), "DOLLY_R", 0.55, {"side": 0.9, "note": "track a convoy of rats"}),
    ((1, "treo", 1), "PUSH", 0.6, {"frac": 0.14, "note": "the notice slaps onto the board"}),
    ((1, "mỗi", 2), "PULL", 0.9, {"to": "deskWide", "note": "open up: Vi with chopsticks and a tail"}),
    ((1, "năm", 1), "PUSH", 0.6, {"frac": 0.1, "note": "the note changes hands"}),
    ((1, "mười", 1), "PUSH", 0.4, {"frac": 0.14, "note": "ten tails tumble into the tray; the board reads 10"}),
    ((1, "đuôi", 2), "DOLLY_L", 0.6, {"side": 0.25, "note": "a small glide as the tails settle"}),
    ((1, "cả", 1), "DOLLY_R", 0.65, {"side": 1.6, "note": "track down the queue"}),
    ((1, "năm", 2), "PUNCH", 0.22, {"frac": 0.1, "note": "the board flips to 500"}),
    ((1, "năm", 3), "CRANE_UP", 1.0, {"up": 1.0, "tilt": 0.5, "note": "rise up the mountain of tails; the board flips to 5.000"}),
    ((1, "hết", 1), "PUSH", 0.5, {"frac": 0.22, "note": "into the empty box"}),
    ((1, "chạy", 1), "PUSH", 0.45, {"frac": 0.12, "note": "rats stream at the lens"}),
    ((1, "đường", 1), "DOLLY_L", 0.5, {"side": 0.4, "note": "follow the stream"}),
    ((1, "cụt", 1), "PUSH", 0.5, {"frac": 0.15, "note": "onto a stump of a tail"}),
    ((1, "cắt", 1), "PUNCH", 0.22, {"frac": 0.12, "note": "snip"}),
    ((1, "thả", 1), "DOLLY_R", 0.6, {"side": 0.35, "note": "follow the released rat"}),
    ((1, "đẻ", 1), "PULL", 0.7, {"frac": -0.18, "note": "babies tumble out of the box"}),
    ((1, "trại", 1), "PULL", 0.85, {"to": "farmWide", "note": "reveal the whole farm"}),
    ((1, "nhà", 1), "DOLLY_R", 0.6, {"side": 0.5, "note": "along the cages"}),
    ((1, "hủy", 1, -0.05), "PUNCH", 0.22, {"frac": 0.14, "note": "the stamp hits"}),
    ((1, "hủy", 1, 0.05), "SHAKE", 0.4, {"note": "stamp impact"}),
    ((1, "thả", 2, -0.1), "CRANE_UP", 1.4, {"to": "farmHigh", "note": "rise over the wall as the rat tide pours into the street"}),
    ((1, "tên", 1), "TILT_UP", 0.7, {"deg": 8, "note": "look up toward the rolled banner"}),
    ((1, "hiệu", 1), "PUSH", 1.0, {"frac": 0.16, "note": "push toward the unrolling banner"}),
    ((1, "làm", 1), "PUSH", 0.7, {"frac": 0.16, "note": "the numbers spin up"}),
    ((1, "chứ", 1), "PULL", 1.0, {"to": "deskSwarm", "note": "pull back: rats everywhere anyway"}),
    ((1, "thật", 1), "PUSH", 0.6, {"frac": 0.08, "note": "the old street"}),
    ((1, "hà", 1), "CRANE_UP", 1.4, {"up": 0.7, "tilt": 0.4, "note": "a slow rise over the old street to the sign"}),
]

ACCENT = set()

TAGS = [
    ((1, "tiền", 1), "5.000", "on the banknotes (generic notes)"),
    ((1, "thưởng", 1), "THƯỞNG 5.000Đ / 1 ĐUÔI CHUỘT", "the bounty notice (the key fact)"),
    ((1, "mười", 1), "10 / 500 / 5.000", "the tally board flips with the voice"),
    ((1, "trại", 1), "TRẠI CHUỘT", "hand-painted sign at the rat farm"),
    ((1, "hủy", 1), "HỦY", "a red stamp over the notice"),
    ((1, "hiệu", 1), "HIỆU ỨNG RẮN HỔ MANG", "a street banner (the name of the effect)"),
    ((1, "hà", 1), "HÀ NỘI 1902", "an enamel street sign in the old-photo ending"),
]

SFX = [
    ((1, "tiền", 1), "slam", "the stack of notes on the desk"),
    ((1, "bắt", 1), "cage", "wire cage snaps shut + a squeak"),
    ((1, "đầy", 1), "clang", "manhole cover blows off"),
    ((1, "đầy", 1, 0.1), "patter", "a swarm of tiny feet + squeaks (bed)"),
    ((1, "vi", 1), "squeak-jump", "the rat leaps, Vi yelps"),
    ((1, "nên", 1), "loudspeaker", "ward loudspeaker: crackle + chime"),
    ((1, "lên", 1), "plop", "a tail into the tin tray"),
    ((1, "mười", 1), "tick", "the tally board flips"),
    ((1, "cả", 1), "crowd", "a murmuring queue (bed)"),
    ((1, "năm", 2), "tick", "the board flips to 500"),
    ((1, "năm", 3), "tick", "the board flips to 5.000"),
    ((1, "hết", 1), "creak", "the empty cash box creaks open + a moth flutter"),
    ((1, "chạy", 1), "patter", "rats again (bed)"),
    ((1, "cắt", 1), "snip", "scissors"),
    ((1, "đẻ", 1), "pops", "babies pop out, squeaking"),
    ((1, "trại", 1), "rattle", "a wall of cages rattles"),
    ((1, "hủy", 1), "stamp", "a heavy rubber stamp"),
    ((1, "thả", 2), "stampede", "cage doors clatter, a rat stampede (bed)"),
    ((1, "hiệu", 1), "banner", "a cloth whoosh + a gong"),
    ((1, "làm", 1), "counter", "a fast mechanical counter"),
    ((1, "và", 3), "projector", "an old film projector purr (bed)"),
]

FAST = {"WHIP", "PUNCH", "ORBIT_L", "ORBIT_R", "SHAKE"}
TRANS_DUR = {"open": 0.0, "push-through": 0.47, "whip": 0.27, "dissolve": 0.47, "cut": 0.0}


def main(p, out):
    out = Path(out)
    words_all = load(p)
    pend = find(words_all, *PREVIEW_END)
    words = [w for w in words_all if w["t"] <= pend["t"] + 1e-6]
    last_end = pend["end"]
    total = round(last_end + END_PAD, 3)
    warns = []
    acts = [{"id": a, "t": 0.0 if i == 0 else round(at(words, an)[0] - MOVE_LEAD, 3), "mood": m, "why": w}
            for i, (a, an, m, w) in enumerate(ACTS)]
    for x, y in zip(acts, acts[1:] + [{"t": total}]):
        x["end"] = round(y["t"], 3)
    shots = []
    for i, (sid, a, lens, trans, note) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else at(words, a)[0] - (MOVE_LEAD if trans != "cut" else 0.12)
        shots.append({"id": sid, "t": round(t0, 3), "lens": lens, "trans": trans, "mood": "day", "note": note, "anchor": label(a)})
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        if a["end"] - a["t"] < 1.2:
            warns.append(f"{a['id']} is only {a['end'] - a['t']:.2f} s")
    beats = []
    for a, move, dur, prm in BEATS:
        t, _ = at(words, a)
        t = max(0.0, t - (MOVE_LEAD if len(a) <= 3 else 0.0))
        beats.append({"t": round(t, 3), "move": move, "dur": dur, "word": label(a),
                      "prm": {k: v for k, v in prm.items() if k != "note"}, "note": prm.get("note", "")})
    beats.sort(key=lambda b: b["t"])
    for b in beats:
        b["shot"] = next(s["id"] for s in reversed(shots) if s["t"] <= b["t"] + 1e-6)
    for s in shots:
        bs = [b for b in beats if b["shot"] == s["id"] and b["move"] != "SHAKE"]
        for x, y in zip(bs, bs[1:]):
            if y["t"] < x["t"] + x["dur"] - 1e-6:
                warns.append(f"{s['id']}: {x['move']} at {x['t']:.2f} overlaps {y['move']} at {y['t']:.2f}")
        if bs and bs[-1]["t"] + bs[-1]["dur"] > s["end"] + 1e-6:
            warns.append(f"{s['id']}: last beat runs past the setup end")
    tags = [{"text": tx, "t": round(at(words, a)[0], 3), "note": nt} for a, tx, nt in TAGS]
    sfx = [{"cue": c, "t": round(at(words, a)[0], 3), "note": nt} for a, c, nt in SFX]
    events = sorted([s["t"] for s in shots[1:]] + [b["t"] for b in beats if b["move"] != "SHAKE"])
    moving = [(b["t"], b["t"] + b["dur"], b["move"] in FAST or "to" in b["prm"]) for b in beats if b["move"] != "SHAKE"]
    grid = [i / FPS for i in range(int(total * FPS))]
    fast = sum(any(a <= g < b and f for a, b, f in moving) for g in grid) / len(grid)
    print(f"{len(shots)} setups, {len(beats)} moves, {len(events)} beats in {total:.2f} s = {len(events) / total * 60:.0f}/min; "
          f"hard cuts {sum(s['trans'] == 'cut' for s in shots)}; fast ~{fast:.0%}; {chunk_count(words)} caption chunks")
    for w in warns:
        print("WARN", w)
    rows = [[w["w"], round(w["t"], 3), round(w["end"], 3)] for w in words]
    out.write_text(
        "// generated by plan/plan_story.py; do not edit\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const CAPTIONS_UNTIL = {round(last_end + CAPTION_TAIL, 3)};\n"
        f"export const ACTS = {json.dumps(acts, ensure_ascii=False)} as const;\n"
        f"export const SHOTS = {json.dumps(shots, ensure_ascii=False)} as const;\n"
        f"export const BEATS = {json.dumps(beats, ensure_ascii=False)} as const;\n"
        f"export const WORDS = {json.dumps(rows, ensure_ascii=False)} as const;\n"
        f"export const TAGS = {json.dumps(tags, ensure_ascii=False)} as const;\n"
        f"export const SFX = {json.dumps(sfx, ensure_ascii=False)} as const;\n", encoding="utf8")
    Path(out.with_name("plan.json")).write_text(json.dumps({"fps": FPS, "duration_s": total, "vo_end_s": last_end, "acts": acts,
                                                            "shots": shots, "beats": beats, "tags": tags, "sfx": sfx, "warnings": warns},
                                                           ensure_ascii=False, indent=1), encoding="utf8")
    md = ["# Plan (generated by plan/plan_story.py)", ""]
    for s in shots:
        md += [f"### {s['id']} {s['t']:.2f}-{s['end']:.2f} s · {s['lens']} · in: {s['trans']}", s["note"],
               "> " + " ".join(w["w"] for w in words if s["t"] - 0.2 <= w["t"] < s["end"] - 0.2), ""]
        md += [f"- {b['t']:.2f} s **{b['move']}** ({b['dur']} s) on {b['word']}: {b['note']}" for b in beats if b["shot"] == s["id"]] + [""]
    md += ["## Tags", ""] + [f"- {x['t']:.2f} s {x['text']}: {x['note']}" for x in tags]
    md += ["", "## SFX", ""] + [f"- {x['t']:.2f} s {x['cue']}: {x['note']}" for x in sfx]
    Path(out.with_name("PLAN.md")).write_text("\n".join(md) + "\n", encoding="utf8")
    print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
