"""The soundtrack of "Vi và chiếc máy bay": voice-over + an original synthesized music bed + story SFX on the plan's
words, each SFX leveled against the voice, then a two-pass loudnorm master to -14 LUFS / -1 dBTP.

    (a library: instruments, filters, leveling and loudnorm used by build_short_audio.py; its own main() is the
    older "Vi" example: python audio/synth.py voice.mp3 plan.json out/audio)

Everything is synthesized here from fixed seeds (no samples, no library tracks), so the music and SFX are original
and the build is repeatable. Writes audio/out/{vo,music,sfx,mix_premaster}.wav and audio/out/master.wav, and prints
the levels it measured (audio-and-voice.md: bed ~14 dB under the speech, -3 dB duck, one-shots ~8 dB under the voice
peak and their loudest 100 ms >= 6 dB under the speech RMS, beds ~20 dB under the speech RMS).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000
DUR = 20.0  # set from plan.json duration_s in main()
N = int(SR * DUR)
db = lambda x: 20 * np.log10(max(float(x), 1e-12))
undb = lambda d: 10 ** (d / 20)


def read_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def write_wav(path, x):
    x = np.atleast_2d(x)
    if x.shape[0] < x.shape[1]:
        x = x.T
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(pcm.shape[1])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def place(buf, sig, t):
    i = int(round(t * SR))
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[max(i, 0):j] += sig[max(0, -i):j - i]


def fade(x, a=0.005, b=0.02):
    x = x.copy()
    na, nb = int(a * SR), int(b * SR)
    if na:
        x[:na] *= np.linspace(0, 1, na)
    if nb:
        x[-nb:] *= np.linspace(1, 0, nb)
    return x


def onepole_lp(x, fc):
    """a one-pole low-pass; fc may be an array (a sweep)"""
    fc = np.broadcast_to(np.asarray(fc, dtype=np.float64), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def hp(x, fc):
    return x - onepole_lp(x, fc)


def band(x, lo, hi):
    return onepole_lp(hp(x, lo), hi)


def rms100_max(x):
    w = int(0.1 * SR)
    if len(x) < w:
        return np.sqrt(np.mean(x ** 2))
    c = np.cumsum(np.concatenate([[0], x ** 2]))
    return float(np.sqrt(np.max(c[w:] - c[:-w]) / w))


# ------------------------------------------------------------------ instruments
def pluck(f, dur, rng, bright=0.5):
    """Karplus-Strong: a ukulele-ish pluck"""
    n = int(dur * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = onepole_lp(buf, 2000 + 6000 * bright)
    out = np.empty(n)
    for i in range(n):
        v = buf[i % p]
        out[i] = v
        buf[i % p] = 0.5 * (v + buf[(i + 1) % p]) * 0.996
    return fade(out, 0.001, 0.05)


def mallet(f, dur):
    """a soft marimba-ish mallet: a sine and a 4x partial, fast decay"""
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 18)
    return fade(x, 0.002, 0.04)


def bell(f, dur):
    t = np.arange(int(dur * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in [(1, 1, 3.2), (2.76, 0.45, 6), (5.4, 0.25, 10), (8.9, 0.1, 16)])
    return fade(x, 0.001, 0.08)


def sine_sweep(f0, f1, dur, decay):
    t = np.arange(int(dur * SR)) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return fade(np.sin(ph) * np.exp(-t * decay), 0.001, 0.01)


NOTE = lambda m: 440.0 * 2 ** ((m - 69) / 12)
CHORDS = {"C": [60, 64, 67, 72], "G": [55, 59, 62, 67], "Am": [57, 60, 64, 69], "F": [53, 57, 60, 65], "Fsus": [53, 58, 60, 65], "E": [52, 56, 59, 64]}


def music(acts, vo_end):
    """110 bpm, C-G-Am-F: strummed plucks, a bass, a shaker and a mallet tune; a held pad in the shadow act"""
    rng = np.random.default_rng(7)
    out = np.zeros(N)
    beat = 60 / 110
    bar = 4 * beat
    shadow = next(a for a in acts if a["mood"] == "shadow")
    s0, s1 = shadow["t"], shadow["end"]
    prog = ["C", "G", "Am", "F"]
    tune = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 81, 79, 76, 77, 74]
    t = 0.0
    k = 0
    while t < DUR:
        ch = CHORDS[prog[k % 4]]
        in_shadow = s0 - 0.1 <= t < s1 - 0.2
        if not in_shadow:
            for st, (b, vel) in enumerate([(0, 1.0), (1.5, 0.6), (2, 0.85), (3, 0.6), (3.5, 0.5)]):
                for j, m in enumerate(ch):
                    place(out, 0.16 * vel * pluck(NOTE(m), 0.9, rng, 0.45), t + b * beat + j * 0.012)
            place(out, 0.35 * mallet(NOTE(ch[0] - 12), 0.6), t)
            place(out, 0.3 * mallet(NOTE(ch[0] - 12), 0.5), t + 2 * beat)
            for e in range(8):  # shaker on the 8ths
                sh = band(rng.uniform(-1, 1, int(0.05 * SR)), 5000, 11000) * np.exp(-np.arange(int(0.05 * SR)) / SR * 60)
                place(out, (0.05 if e % 2 else 0.035) * sh, t + e * beat / 2)
            if t >= 1.0:  # the mallet tune on the beats (enters after the first second, leaves room for the hook)
                for b in range(4):
                    m = tune[(k * 4 + b) % len(tune)]
                    place(out, 0.12 * mallet(NOTE(m), 0.5), t + b * beat)
        t += bar
        k += 1
    # the shadow act: a soft held pad (Am -> Fsus -> E), filtered and low: hushed, a little suspense
    pad_t = np.arange(int((s1 - s0 + 0.6) * SR)) / SR
    pad = np.zeros_like(pad_t)
    seg = (s1 - s0) / 3
    for i, name in enumerate(["Am", "Fsus", "E"]):
        env = np.clip((pad_t - i * seg) / 0.25, 0, 1) * np.clip(((i + 1) * seg + 0.3 - pad_t) / 0.3, 0, 1)
        for m in CHORDS[name]:
            pad += env * 0.06 * (np.sin(2 * np.pi * NOTE(m - 12) * pad_t) + 0.3 * np.sin(2 * np.pi * NOTE(m) * 1.003 * pad_t))
    place(out, onepole_lp(pad, 900), s0 - 0.1)
    # end: a 0.6 s fade
    nf = int(0.6 * SR)
    out[-nf:] *= np.linspace(1, 0, nf)
    return out


# ------------------------------------------------------------------ SFX (one function per plan cue)
def sfx_cue(cue, rng):
    if cue == "ding":
        return bell(NOTE(88), 1.4), "one-shot"
    if cue == "chomp":
        thump = sine_sweep(140, 60, 0.12, 25)
        crunch = band(rng.uniform(-1, 1, int(0.09 * SR)), 1800, 5200) * np.exp(-np.arange(int(0.09 * SR)) / SR * 35)
        x = np.zeros(int(0.14 * SR))
        x[: len(thump)] += thump
        x[int(0.01 * SR): int(0.01 * SR) + len(crunch)] += 0.8 * crunch
        return fade(x), "one-shot"
    if cue in ("flip", "flip-bell"):
        x = np.zeros(int((1.6 if cue == "flip-bell" else 0.14) * SR))
        for i in range(3):
            c = band(rng.uniform(-1, 1, int(0.008 * SR)), 2500, 9000)
            place(x, 0.9 * c, i * 0.035)
        if cue == "flip-bell":
            for j, m in enumerate([84, 88, 91, 96]):
                place(x, 0.5 * bell(NOTE(m), 1.2), 0.12 + j * 0.07)
        return fade(x), "one-shot"
    if cue == "jet-rumble":
        n = int(3.4 * SR)
        x = onepole_lp(onepole_lp(rng.uniform(-1, 1, n), 180), 180)
        env = np.linspace(0, 1, n) ** 1.5
        return fade(x * env, 0.2, 0.3), "bed"
    if cue == "jet-roar":
        # swells to the fly-by peak 2.05 s in (qua + 0.9), then drops in pitch and fades: a cartoon Doppler pass
        n = int(4.0 * SR)
        t = np.arange(n) / SR
        pk = 2.05
        fc = np.where(t < pk, 400 + 2200 * (t / pk) ** 2, 2600 * np.exp(-(t - pk) * 1.4) + 300)
        x = onepole_lp(rng.uniform(-1, 1, n), fc) + 0.6 * onepole_lp(rng.uniform(-1, 1, n), fc * 0.25)
        env = np.where(t < pk, (t / pk) ** 2.2, np.exp(-(t - pk) * 1.3))
        return fade(x * env, 0.05, 0.3), "roar"
    if cue == "gust":
        n = int(1.8 * SR)
        t = np.arange(n) / SR
        whoosh = band(rng.uniform(-1, 1, n), 250, 1600) * np.sin(np.pi * np.clip(t / 1.6, 0, 1)) ** 1.5
        flutter = hp(rng.uniform(-1, 1, n), 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * t)) * np.clip(1 - np.abs(t - 0.7) / 0.6, 0, 1)
        return fade(whoosh + 0.35 * flutter, 0.02, 0.1), "one-shot"
    if cue == "boing":
        # a cartoon boing: a low sine with a fast vibrato that settles, and a tiny spring twang on top
        n = int(0.9 * SR)
        t = np.arange(n) / SR
        f = 180 * (1 + 0.35 * np.exp(-t * 4) * np.sin(2 * np.pi * 14 * t)) * (1 + 0.6 * np.exp(-t * 9))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
        x += 0.3 * np.sin(2 * np.pi * np.cumsum(f * 3.01) / SR) * np.exp(-t * 7)
        return fade(x, 0.002, 0.08), "one-shot"
    if cue == "squeak":
        # rubbery faces on glass: three short squeaks with a wobbling pitch
        x = np.zeros(int(0.7 * SR))
        for i, (f0, d) in enumerate([(1900, 0.13), (2300, 0.11), (2050, 0.16)]):
            t = np.arange(int(d * SR)) / SR
            f = f0 * (1 + 0.06 * np.sin(2 * np.pi * 38 * t)) * (1 + 0.12 * t / d)
            sq = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
            place(x, 0.7 * fade(sq * np.sin(np.pi * t / d), 0.004, 0.01), 0.05 + i * 0.17)
        return x, "one-shot"
    if cue == "scream":
        # a tiny chorus of high, wavering cartoon screams (sawtooth-ish voices through a vowel formant)
        n = int(1.25 * SR)
        t = np.arange(n) / SR
        x = np.zeros(n)
        for k, (f0, vib, ph) in enumerate([(820, 6.5, 0.0), (980, 7.3, 1.1), (1150, 5.9, 2.3), (700, 8.1, 0.7)]):
            f = f0 * (1 + 0.25 * np.clip(t / 0.15, 0, 1)) * (1 + 0.04 * np.sin(2 * np.pi * vib * t + ph)) * (1 - 0.18 * np.clip((t - 0.7) / 0.5, 0, 1))
            p = np.cumsum(f) / SR
            v = sum(np.sin(2 * np.pi * h * p) / h for h in range(1, 7))
            x += v * (1 + 0.15 * np.sin(2 * np.pi * 3 * t + k))
        x = band(x, 600, 3200)
        env = np.clip(t / 0.05, 0, 1) * np.clip((1.25 - t) / 0.4, 0, 1)
        return fade(x * env, 0.01, 0.05), "one-shot"
    if cue == "zoom-off":
        # the plane floors it: a rising jet whine + a noise whoosh that shoots away, and a little pop at the start
        n = int(1.6 * SR)
        t = np.arange(n) / SR
        whine = np.sin(2 * np.pi * np.cumsum(500 * 2 ** (t * 2.2)) / SR) * np.exp(-t * 1.6) * np.clip(t / 0.05, 0, 1)
        fc = 800 + 5000 * np.clip(t / 0.35, 0, 1) * np.exp(-np.clip(t - 0.35, 0, None) * 2.5)
        whoosh = onepole_lp(rng.uniform(-1, 1, n), fc) * np.sin(np.pi * np.clip(t / 1.5, 0, 1)) ** 0.7
        x = 0.35 * whine + whoosh
        place(x, 0.8 * sine_sweep(320, 90, 0.08, 30), 0.0)
        return fade(x, 0.003, 0.15), "one-shot"
    if cue == "gulp":
        x = np.zeros(int(0.32 * SR))
        place(x, 0.8 * sine_sweep(700, 220, 0.05, 30), 0.0)
        place(x, sine_sweep(320, 110, 0.18, 9), 0.09)
        return fade(x), "one-shot"
    raise SystemExit(f"no synth for SFX cue {cue!r}")


def main(vo_path, plan_path, out_dir):
    global DUR, N
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    plan = json.loads(Path(plan_path).read_text(encoding="utf8"))
    DUR = float(plan["duration_s"])  # v2: the length follows the voice-over (+0.7 s)
    N = int(SR * DUR)
    vo_end = plan["vo_end_s"]
    vo = np.zeros(N)
    v = read_audio(vo_path)
    place(vo, v, 0.0)
    # speech level: RMS over 20 ms frames louder than -45 dBFS
    fr = int(0.02 * SR)
    frames = vo[: len(vo) // fr * fr].reshape(-1, fr)
    frms = np.sqrt((frames ** 2).mean(axis=1))
    speech_rms = float(np.sqrt(np.mean(frms[frms > undb(-45)] ** 2)))
    speech_peak = float(np.max(np.abs(vo)))
    print(f"voice: RMS {db(speech_rms):.1f} dBFS (speech frames), peak {db(speech_peak):.1f} dBFS, ends {vo_end:.2f} s")

    # music: 14 dB under the speech RMS; -3 dB duck while the voice speaks (fast attack, slow release); +3 dB in the
    # wordless half (no voice to sit under), never above the SFX
    mus = music(plan["acts"], vo_end)
    mus *= undb(db(speech_rms) - 14) / max(np.sqrt(np.mean(mus[: int(vo_end * SR)] ** 2)), 1e-9)
    act = np.repeat(frms > undb(-45), fr)
    act = np.concatenate([act, np.zeros(N - len(act), dtype=bool)])
    duck = np.where(act, undb(-3), 1.0)
    duck = onepole_lp(onepole_lp(duck, 6), 6)  # ~ 25 ms attack / ~300 ms release smoothing
    tail = 1 + (undb(3) - 1) * np.clip((np.arange(N) / SR - (vo_end + 0.3)) / 0.8, 0, 1)
    mus *= duck * tail

    # SFX, each leveled against the voice
    rng = np.random.default_rng(11)
    sfx = np.zeros(N)
    report = []
    for c in plan["sfx"]:
        x, kind = sfx_cue(c["cue"], rng)
        if kind == "bed":
            g = undb(db(speech_rms) - 14) / max(rms100_max(x), 1e-9)  # the rumble rises to ~14 dB under the speech RMS
        elif kind == "roar":
            g = undb(db(speech_rms) - 6) / max(rms100_max(x), 1e-9)  # the fly-by peak: loudest 100 ms 6 dB under
        else:
            g = min(undb(db(speech_peak) - 8) / max(np.max(np.abs(x)), 1e-9), undb(db(speech_rms) - 6) / max(rms100_max(x), 1e-9))
        x = x * g
        place(sfx, x, c["t"])
        report.append(f"  {c['t']:6.2f} s {c['cue']:<11} peak {db(np.max(np.abs(x))):6.1f} dBFS, loudest 100 ms "
                      f"{db(rms100_max(x)) - db(speech_rms):+5.1f} dB vs speech RMS")
    print("SFX:")
    print("\n".join(report))

    mix = vo + mus + sfx
    write_wav(out / "vo.wav", vo)
    write_wav(out / "music.wav", mus)
    write_wav(out / "sfx.wav", sfx)
    write_wav(out / "mix_premaster.wav", np.stack([mix, mix]))
    print(f"music bed: {db(np.sqrt(np.mean(mus[: int(vo_end * SR)] ** 2))) - db(speech_rms):+.1f} dB vs speech RMS under the voice")

    # two-pass loudnorm to -14 LUFS integrated, -1 dBTP, LRA <= 7
    pre = out / "mix_premaster.wav"
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1:LRA=7:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    j = json.loads(meas[meas.rindex("{"): meas.rindex("}") + 1])
    flt = (f"loudnorm=I=-14:TP=-1:LRA=7:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
           f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true:print_format=summary")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", flt + ",aresample=48000", "-t", f"{DUR}", str(out / "master.wav")], check=True)
    print("wrote", out / "master.wav")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
