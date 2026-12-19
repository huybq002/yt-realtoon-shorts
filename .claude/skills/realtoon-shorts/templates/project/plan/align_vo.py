"""Word timings for a Vietnamese voice-over: CTC forced alignment of YOUR script to the audio, checked against Whisper.

    ~/.cache/vo-align/.venv/bin/python plan/align_vo.py vo/voice.wav vo/script.txt vo/timings.json [vo/whisper/voice.json]

- Model: dragonSwing/wav2vec2-base-vietnamese (Apache-2.0, a Vietnamese wav2vec2 CTC model, 20 ms frames).
- The script is aligned letter by letter (Viterbi over the CTC lattice), so every script word gets a time, even words
  a recognizer would mishear. Numbers are tried in every common reading (2026: "hai nghìn không trăm hai mươi sáu",
  "hai ngàn ...", "hai không hai sáu"; 105: "... linh năm" / "... lẻ năm"; ...) and the reading the audio fits best is
  kept.
- Optional Whisper JSON (whisper-cli -ojf -ml 1 -sow): a cross-check that every script word was heard.
Writes {"turns": [{"turn": 1, "words": [{"w", "t", "end"}, ...]}]}: the format plan/plan_src.py reads. "w" is the
word exactly as written in the script (punctuation kept, which the captions use to break lines).
"""
import itertools
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

MODEL = "dragonSwing/wav2vec2-base-vietnamese"
SR = 16000
LOW_SCORE = -2.5  # mean log-prob per frame below this: flag the word for a listen
HOP = 0.01        # loudness frame, s
SIL_DB = -38.0    # quieter frames are a pause
SNAP = 8          # pull an onset back to a pause end at most this many frames (80 ms: a soft v/ph/x onset)

DIG = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]


def nfc(s):
    return unicodedata.normalize("NFC", s)


def read_under_1000(n, full, linh, nghin_zero_hundreds):
    """readings of 0..999 inside a bigger number (full=True: always say the hundreds, e.g. 'không trăm')"""
    h, t, u = n // 100, (n // 10) % 10, n % 10
    out = []
    if h or full:
        out += [DIG[h], "trăm"]
    if t == 0:
        if u:
            if h or full:
                out += [linh]
            out += [DIG[u]]
        return out
    if t == 1:
        out += ["mười"]
        if u == 5:
            out += ["lăm"]
        elif u:
            out += [DIG[u]]
        return out
    out += [DIG[t], "mươi"]
    if u == 1:
        out += ["mốt"]
    elif u == 4:
        out += ["tư"]
    elif u == 5:
        out += ["lăm"]
    elif u:
        out += [DIG[u]]
    return out


def number_readings(s):
    """all plausible spoken forms of a digit string, most common first"""
    n = int(s)
    outs = []
    if n == 0:
        return [["không"]]
    for thousand, linh in itertools.product(["nghìn", "ngàn"], ["linh", "lẻ"]):
        if n >= 1_000_000:
            break
        if n >= 1000:
            w = read_under_1000(n // 1000, False, linh, False) + [thousand]
            if n % 1000:
                w += read_under_1000(n % 1000, True, linh, True)
        else:
            w = read_under_1000(n, False, linh, False)
        outs.append(w)
    if 2 <= len(s) <= 4:  # digit by digit: years, codes
        outs.append([DIG[int(c)] for c in s])
    if 1000 <= n <= 9999 and n % 100:  # "hai mươi hai mươi sáu" style splits are rare in VN; skip
        pass
    seen, uniq = set(), []
    for w in outs:
        k = " ".join(w)
        if k not in seen:
            seen.add(k)
            uniq.append(w)
    return uniq


def spoken(word):
    """letters of a script word for the aligner; None for digit groups (expanded later)"""
    w = nfc(word.lower())
    core = "".join(ch for ch in w if ch.isalnum())
    return core


def emissions(wav_path, proc, model):
    x, sr = sf.read(str(wav_path), dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != SR:
        raise SystemExit(f"{wav_path}: {sr} Hz, convert to 16 kHz mono first (ffmpeg -ar 16000 -ac 1)")
    inp = proc(x, sampling_rate=SR, return_tensors="pt")
    with torch.inference_mode():
        logits = model(inp.input_values).logits[0]
    lp = torch.log_softmax(logits, dim=-1).numpy()
    return lp, len(x) / SR


def loudness(wav_path):
    x, _ = sf.read(str(wav_path), dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    hop = int(SR * HOP)
    m = len(x) // hop
    rms = np.sqrt((x[: m * hop].reshape(m, hop) ** 2).mean(axis=1))
    return 20 * np.log10(rms + 1e-9)


def viterbi(lp, tokens, blank):
    """CTC forced alignment: returns (score, frame of each token's first emission, last emission)"""
    T = lp.shape[0]
    L = len(tokens)
    S = 2 * L + 1
    ext = np.full(S, blank)
    ext[1::2] = tokens
    NEG = -1e30
    dp = np.full(S, NEG)
    dp[0] = lp[0, ext[0]]
    if S > 1:
        dp[1] = lp[0, ext[1]]
    back = np.zeros((T, S), dtype=np.int8)  # 0 stay, 1 from s-1, 2 from s-2
    skip_ok = np.zeros(S, dtype=bool)
    skip_ok[2:] = (ext[2:] != blank) & (ext[2:] != ext[:-2])
    for t in range(1, T):
        a = dp
        b = np.concatenate([[NEG], dp[:-1]])
        c = np.where(skip_ok, np.concatenate([[NEG, NEG], dp[:-2]]), NEG)
        stack = np.stack([a, b, c])
        arg = stack.argmax(axis=0)
        dp = stack[arg, np.arange(S)] + lp[t, ext]
        back[t] = arg
    s = S - 1 if S == 1 or dp[S - 1] >= dp[S - 2] else S - 2
    score = dp[s]
    path = np.zeros(T, dtype=np.int64)
    for t in range(T - 1, -1, -1):
        path[t] = s
        s -= int(back[t, s])
    first = np.full(L, -1)
    last = np.full(L, -1)
    for t, st in enumerate(path):
        if st % 2 == 1:
            k = st // 2
            if first[k] < 0:
                first[k] = t
            last[k] = t
    return score, first, last, path


def build(units, vocab):
    """units: list of letter strings (one per spoken word) -> token ids with '|' between words, word index per token"""
    toks, owner = [], []
    for i, u in enumerate(units):
        if i:
            toks.append(vocab["|"])
            owner.append(-1)
        for ch in u:
            if ch not in vocab:
                raise SystemExit(f"letter {ch!r} in {u!r} is not in the model alphabet")
            toks.append(vocab[ch])
            owner.append(i)
    return np.array(toks), owner


def align(lp, script_words, choice, vocab, blank):
    """choice[i] = list of spoken syllables for script word i"""
    units, word_of_unit = [], []
    for i, sy in enumerate(choice):
        for s in sy:
            units.append(s)
            word_of_unit.append(i)
    toks, owner = build(units, vocab)
    score, first, last, path = viterbi(lp, toks, blank)
    return score, units, word_of_unit, owner, first, last, path


def whisper_check(script_words, whisper_json):
    heard = []
    for seg in json.loads(Path(whisper_json).read_text(encoding="utf8"))["transcription"]:
        heard += [spoken(w) for w in seg["text"].split() if spoken(w)]
    import difflib
    a = [spoken(w) for w in script_words]
    miss = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, heard, autojunk=False).get_opcodes():
        if op != "equal":
            miss.append((" ".join(script_words[i1:i2]) or "-", " ".join(heard[j1:j2]) or "-"))
    return miss


def main(wav, script, out, whisper_json=None):
    script_words = nfc(Path(script).read_text(encoding="utf8")).split()
    proc = Wav2Vec2Processor.from_pretrained(MODEL)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL, use_safetensors=True).eval()
    vocab = proc.tokenizer.get_vocab()
    blank = vocab[proc.tokenizer.pad_token]
    lp, dur = emissions(wav, proc, model)
    fs = dur / lp.shape[0]  # seconds per frame (~0.02)

    options = []
    for w in script_words:
        core = spoken(w)
        if not core:
            raise SystemExit(f"script word {w!r} has no letters or digits")
        if core.isdigit():
            options.append([r for r in number_readings(core)])
        elif any(ch.isdigit() for ch in core):
            raise SystemExit(f"script word {w!r} mixes letters and digits: write it out the way it is spoken")
        else:
            options.append([[core]])
    choice = [o[0] for o in options]
    best = align(lp, script_words, choice, vocab, blank)
    readings = {}
    for i, o in enumerate(options):
        if len(o) < 2:
            continue
        scored = []
        for r in o:
            trial = list(choice)
            trial[i] = r
            res = align(lp, script_words, trial, vocab, blank)
            scored.append((res[0], r, res))
        scored.sort(key=lambda z: -z[0])
        choice[i] = scored[0][1]
        best = scored[0][2]
        readings[script_words[i]] = [(" ".join(r), round(float(s - scored[0][0]), 1)) for s, r, _ in scored]

    score, units, word_of_unit, owner, first, last, path = best
    starts = [None] * len(script_words)
    ends = [None] * len(script_words)
    frames_of = [[] for _ in script_words]
    for k, ow in enumerate(owner):
        if ow < 0:
            continue
        wi = word_of_unit[ow]
        f0, f1 = first[k], last[k]
        starts[wi] = f0 if starts[wi] is None else min(starts[wi], f0)
        ends[wi] = f1 if ends[wi] is None else max(ends[wi], f1)
    # per word confidence: mean log-prob of the frames the path spends on its letters
    ext_owner = {}
    for t, st in enumerate(path):
        if st % 2 == 1:
            ow = owner[st // 2]
            if ow >= 0:
                frames_of[word_of_unit[ow]].append(t)
    toks, _ = build(units, vocab)
    db = loudness(wav)
    rows = []
    for i, w in enumerate(script_words):
        fr = frames_of[i]
        conf = float(np.mean([lp[t, toks[path[t] // 2]] for t in fr])) if fr else -99.0
        rows.append({"w": w, "t": starts[i] * fs, "end": (ends[i] + 1) * fs, "conf": conf})
    for i, r in enumerate(rows):
        # CTC spikes sit inside a sound: pull an onset back to a pause end just before it ...
        f = int(r["t"] / HOP)
        k = f
        while k > 0 and f - k < SNAP and db[k - 1] > SIL_DB:
            k -= 1
        if f - k < SNAP and k > 0 and (i == 0 or k * HOP >= rows[i - 1]["end"]):
            r["t"] = k * HOP
        # ... and carry an end on to where the sound fades (or the next word starts)
        nxt = rows[i + 1]["t"] if i + 1 < len(rows) else len(db) * HOP
        g = int(r["end"] / HOP)
        while g < len(db) and db[g] > SIL_DB and (g + 1) * HOP <= nxt:
            g += 1
        r["end"] = max(r["end"], min(g * HOP, nxt))
    for r in rows:
        r["t"], r["end"] = round(r["t"], 3), round(r["end"], 3)

    Path(out).write_text(json.dumps({"turns": [{"turn": 1, "words": [{k: r[k] for k in ("w", "t", "end")}
                                                                       for r in rows]}]},
                                    ensure_ascii=False, indent=1), encoding="utf8")
    print(f"{len(rows)} words aligned to {dur:.2f} s of audio")
    for w, rs in readings.items():
        print(f"number {w}: read as \"{rs[0][0]}\"" + "".join(f"; \"{r}\" fits {d:+.1f}" for r, d in rs[1:]))
    if whisper_json:
        miss = whisper_check(script_words, whisper_json)
        print("whisper check: " + ("every script word heard" if not miss else
                                   "differences " + "; ".join(f"script \"{a}\" / heard \"{b}\"" for a, b in miss)))
    low = [r["w"] for r in rows if r["conf"] < LOW_SCORE]
    print("low-confidence words: " + (", ".join(low) if low else "none"))
    print(f"{'#':>3}  {'word':<10} {'start':>6} {'end':>6}  conf")
    for k, r in enumerate(rows, 1):
        print(f"{k:>3}  {r['w']:<10} {r['t']:6.2f} {r['end']:6.2f}  {r['conf']:5.2f}")
    print("wrote", out)


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
