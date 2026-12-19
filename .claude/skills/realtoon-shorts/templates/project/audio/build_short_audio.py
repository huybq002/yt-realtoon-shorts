"""Soundtrack of the "Thưởng đuôi chuột" preview: the voice-over, an original synthesized bed (a bouncy 124 bpm
pluck-and-mallet groove, minor-ish and sneaky), the plan's SFX each leveled against the voice, a -14 LUFS master.
Reuses the instruments and the leveling of synth.py (every SFX cue of the plan needs a synth in cue()).

    python audio/build_short_audio.py vo/voice.mp3 src/<story>/plan.json out/audio
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import synth as A  # noqa: E402

SR = A.SR


def music(dur, rng, acts=None):
    """the groove for the day act; a soft pad for the dusk explanation; a music box for 1902"""
    acts = acts or [{"mood": "day", "t": 0, "end": dur}]
    n = int(dur * SR)
    out = np.zeros(n)
    day_end = next((a["t"] for a in acts if a["mood"] != "day"), dur)
    beat = 60 / 124
    prog = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]  # Am F G E: sneaky, with a pull back
    riff = [69, 72, 71, 69, 67, 69, 64, 65]
    t = 0.0
    k = 0
    while t < day_end - 0.2:
        ch = prog[k % 4]
        A.place(out, 0.4 * A.mallet(A.NOTE(ch[0] - 24), 0.35), t)
        A.place(out, 0.3 * A.mallet(A.NOTE(ch[0] - 24), 0.3), t + 2 * beat)
        for b in (1, 3):  # off-beat plucked stabs
            for j, m in enumerate(ch):
                A.place(out, 0.1 * A.pluck(A.NOTE(m), 0.35, rng, 0.6), t + b * beat + 0.5 * beat + j * 0.01)
        for e in range(8):
            sh = A.band(rng.uniform(-1, 1, int(0.04 * SR)), 6000, 11000) * np.exp(-np.arange(int(0.04 * SR)) / SR * 70)
            A.place(out, (0.045 if e % 2 else 0.03) * sh, t + e * beat / 2)
        for b in range(8):  # a tiptoe riff on the 8ths (pizzicato-ish plucks)
            if (k * 8 + b) % 3 != 2:
                A.place(out, 0.09 * A.pluck(A.NOTE(riff[(k * 8 + b) % 8]), 0.25, rng, 0.8), t + b * beat / 2)
        t += 4 * beat
        k += 1
    # the groove stops with a little descending pluck at the end of the day act
    if day_end < dur:
        cut = int((day_end - 0.15) * SR)
        out[cut:] = 0
        for j, m in enumerate([72, 69, 65, 64]):
            A.place(out, 0.12 * A.pluck(A.NOTE(m), 0.5, rng, 0.7), day_end - 0.15 + j * 0.07)
    for a in acts:
        if a["mood"] == "dusk":  # a warm, slow pad (Am - F - C - G), soft
            seg = (a["end"] - a["t"]) / 4
            tt = np.arange(int((a["end"] - a["t"] + 0.5) * SR)) / SR
            pad = np.zeros_like(tt)
            for i, name in enumerate([[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]):
                env = np.clip((tt - i * seg) / 0.4, 0, 1) * np.clip(((i + 1) * seg + 0.4 - tt) / 0.4, 0, 1)
                for m in name:
                    pad += env * 0.05 * (np.sin(2 * np.pi * A.NOTE(m) * tt) + 0.3 * np.sin(2 * np.pi * A.NOTE(m + 12) * 1.002 * tt))
            A.place(out, A.onepole_lp(pad, 1400), a["t"])
        if a["mood"] == "sepia":  # a music box: high bell plucks, slow
            box = [84, 88, 91, 88, 86, 84, 81, 84, 79]
            for j, m in enumerate(box):
                tj = a["t"] + 0.2 + j * 0.42
                if tj < dur - 0.3:
                    A.place(out, 0.1 * A.bell(A.NOTE(m), 0.9), tj)
    nf = int(0.5 * SR)
    out[-nf:] *= np.linspace(1, 0, nf)
    return out


def squeak(rng, f0=2600, d=0.12):
    t = np.arange(int(d * SR)) / SR
    f = f0 * (1 + 0.25 * np.sin(np.pi * t / d)) * (1 + 0.05 * np.sin(2 * np.pi * 45 * t))
    return A.fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d), 0.003, 0.01)


def cue(c, rng):
    if c == "slam":
        x = np.zeros(int(0.3 * SR))
        A.place(x, A.sine_sweep(160, 55, 0.18, 18), 0)
        A.place(x, 0.7 * A.band(rng.uniform(-1, 1, int(0.12 * SR)), 900, 5000) * np.exp(-np.arange(int(0.12 * SR)) / SR * 40), 0)
        return A.fade(x), "one-shot"
    if c == "cage":
        x = np.zeros(int(0.5 * SR))
        for i, f in enumerate([1900, 2650, 3400]):
            A.place(x, 0.4 * A.bell(f, 0.3), 0.0 + i * 0.004)
        A.place(x, 0.6 * A.band(rng.uniform(-1, 1, int(0.05 * SR)), 2000, 9000), 0)
        A.place(x, 0.5 * squeak(rng, 3000, 0.1), 0.12)
        return A.fade(x), "one-shot"
    if c == "clang":
        x = sum(a * A.bell(f, 1.2) for f, a in [(310, 1), (523, 0.6), (871, 0.4), (1330, 0.25)])
        x[: int(0.06 * SR)] += A.band(rng.uniform(-1, 1, int(0.06 * SR)), 300, 4000)
        return A.fade(x, 0.001, 0.2), "one-shot"
    if c == "patter":
        n = int(2.2 * SR)
        x = np.zeros(n)
        for i in range(260):  # tiny claw clicks
            tt = rng.uniform(0, 2.1)
            click = A.band(rng.uniform(-1, 1, int(0.006 * SR)), 2500, 8000)
            A.place(x, rng.uniform(0.2, 0.6) * click, tt)
        for i in range(14):
            A.place(x, 0.35 * squeak(rng, rng.uniform(2300, 3600), rng.uniform(0.06, 0.14)), rng.uniform(0.05, 2.0))
        env = np.clip(np.arange(n) / SR / 0.15, 0, 1) * np.clip((2.2 - np.arange(n) / SR) / 0.6, 0, 1)
        return x * env, "bed"
    if c == "squeak-jump":
        x = np.zeros(int(0.5 * SR))
        A.place(x, squeak(rng, 2900, 0.16), 0)
        A.place(x, 0.6 * A.sine_sweep(420, 900, 0.2, 4), 0.12)  # a little "boing" of her hop
        return A.fade(x), "one-shot"
    if c == "loudspeaker":
        n = int(1.0 * SR)
        t = np.arange(n) / SR
        fb = np.sin(2 * np.pi * 2900 * t) * np.exp(-t * 6) * 0.5
        crackle = A.band(rng.uniform(-1, 1, n), 800, 4000) * (rng.uniform(0, 1, n) > 0.97) * 1.5
        x = fb + crackle * np.exp(-t * 3)
        for i, m in enumerate([76, 72, 79]):  # a three-note announcement chime
            A.place(x, 0.5 * A.band(A.bell(A.NOTE(m), 0.5), 400, 3500), 0.18 + i * 0.16)
        return A.fade(x, 0.002, 0.1), "one-shot"
    if c == "plop":
        x = np.zeros(int(0.3 * SR))
        A.place(x, A.sine_sweep(900, 300, 0.07, 30), 0)
        A.place(x, 0.4 * A.bell(1500, 0.2), 0.01)
        return A.fade(x), "one-shot"
    if c == "tick":  # a card flip on the tally board
        x = np.zeros(int(0.2 * SR))
        for i in range(2):
            A.place(x, 0.8 * A.band(rng.uniform(-1, 1, int(0.01 * SR)), 1500, 7000), i * 0.05)
        A.place(x, 0.3 * A.mallet(A.NOTE(84), 0.15), 0.06)
        return A.fade(x), "one-shot"
    if c == "crowd":  # a murmur: many band-passed noise "voices" with slow syllable envelopes
        n = int(2.4 * SR)
        tt = np.arange(n) / SR
        x = np.zeros(n)
        for v in range(8):
            f0 = rng.uniform(300, 900)
            syl = 0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(3, 5) * tt + rng.uniform(0, 6))
            x += A.band(rng.uniform(-1, 1, n), f0, f0 * 2.2) * syl
        return x * np.clip(tt / 0.3, 0, 1) * np.clip((2.4 - tt) / 0.5, 0, 1), "bed"
    if c == "creak":  # the box hinge + a moth flutter
        n = int(1.1 * SR)
        tt = np.arange(n) / SR
        f = 380 + 160 * np.sin(2 * np.pi * 1.6 * tt) + 40 * rng.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1))
        creak = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.clip(tt / 0.05, 0, 1) * np.clip((0.5 - tt) / 0.1, 0, 1)
        flutter = A.band(rng.uniform(-1, 1, n), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * tt)) * np.clip((tt - 0.35) / 0.1, 0, 1) * np.clip((1.1 - tt) / 0.3, 0, 1)
        return A.fade(0.25 * A.band(creak, 200, 3000) + 0.6 * flutter, 0.005, 0.05), "one-shot"
    if c == "snip":
        x = np.zeros(int(0.25 * SR))
        A.place(x, A.band(rng.uniform(-1, 1, int(0.03 * SR)), 3000, 11000) * np.exp(-np.arange(int(0.03 * SR)) / SR * 80), 0)
        A.place(x, 0.5 * A.bell(4200, 0.12), 0.005)
        return A.fade(x), "one-shot"
    if c == "pops":  # babies popping out, each with a tiny squeak
        x = np.zeros(int(1.0 * SR))
        for i in range(9):
            A.place(x, 0.6 * A.sine_sweep(500, 1400, 0.04, 20), i * 0.07)
            A.place(x, 0.35 * squeak(rng, rng.uniform(3200, 4200), 0.06), i * 0.07 + 0.02)
        return A.fade(x), "one-shot"
    if c == "rattle":  # a wall of wire cages
        x = np.zeros(int(0.9 * SR))
        for i in range(40):
            A.place(x, rng.uniform(0.2, 0.6) * A.bell(rng.uniform(1500, 3800), 0.08), rng.uniform(0, 0.8))
        return A.fade(x, 0.005, 0.1), "one-shot"
    if c == "stamp":
        x = np.zeros(int(0.35 * SR))
        A.place(x, A.sine_sweep(140, 50, 0.2, 14), 0)
        A.place(x, 0.5 * A.band(rng.uniform(-1, 1, int(0.05 * SR)), 300, 2500), 0)
        return A.fade(x), "one-shot"
    if c == "stampede":  # cage doors clatter, then a rumble of thousands of tiny feet
        n = int(2.6 * SR)
        tt = np.arange(n) / SR
        x = np.zeros(n)
        for i in range(12):
            A.place(x, 0.6 * A.bell(rng.uniform(1200, 2600), 0.15), i * 0.03)
        rumble = A.onepole_lp(rng.uniform(-1, 1, n), 300) * np.clip((tt - 0.2) / 0.4, 0, 1)
        claws = np.zeros(n)
        for i in range(900):
            A.place(claws, rng.uniform(0.1, 0.4) * A.band(rng.uniform(-1, 1, int(0.004 * SR)), 2500, 8000), rng.uniform(0.2, 2.5))
        return (x + 1.5 * rumble + claws) * np.clip((2.6 - tt) / 0.6, 0, 1), "bed"
    if c == "banner":  # a cloth whoosh + a gong
        n = int(2.2 * SR)
        tt = np.arange(n) / SR
        whoosh = A.band(rng.uniform(-1, 1, n), 300, 2400) * np.sin(np.pi * np.clip(tt / 0.6, 0, 1)) ** 2
        gong = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, a, d in [(110, 1, 1.2), (164, 0.6, 1.6), (262, 0.4, 2.2), (393, 0.25, 3)])
        return A.fade(0.6 * whoosh + 0.8 * np.where(tt > 0.45, np.roll(gong, int(0.45 * SR)), 0), 0.01, 0.3), "one-shot"
    if c == "counter":  # a fast mechanical counter, accelerating
        x = np.zeros(int(1.4 * SR))
        tick = 0.0
        k = 0
        while tick < 1.2:
            A.place(x, 0.5 * A.band(rng.uniform(-1, 1, int(0.004 * SR)), 2000, 8000), tick)
            tick += max(0.018, 0.09 * (1 - k / 40))
            k += 1
        A.place(x, 0.4 * A.bell(A.NOTE(88), 0.4), 1.2)
        return A.fade(x), "one-shot"
    if c == "projector":  # an old film projector purr (a soft clatter at 24 Hz)
        n = int(5.0 * SR)
        tt = np.arange(n) / SR
        x = A.band(rng.uniform(-1, 1, n), 400, 3000) * (0.4 + 0.6 * (np.sin(2 * np.pi * 24 * tt) > 0.7))
        return x * np.clip(tt / 0.5, 0, 1) * np.clip((5.0 - tt) / 0.8, 0, 1), "bed"
    raise SystemExit(f"no synth for {c!r}")


def main(vo_path, plan_path, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    plan = json.loads(Path(plan_path).read_text(encoding="utf8"))
    dur = float(plan["duration_s"])
    A.DUR, A.N = dur, int(SR * dur)
    N = A.N
    vo = np.zeros(N)
    v = A.read_audio(vo_path)
    A.place(vo, v[:N], 0.0)
    fade_n = int(0.25 * SR)
    vo[-fade_n:] *= np.linspace(1, 0, fade_n)  # no click at the end
    fr = int(0.02 * SR)
    frames = vo[: len(vo) // fr * fr].reshape(-1, fr)
    frms = np.sqrt((frames ** 2).mean(axis=1))
    speech_rms = float(np.sqrt(np.mean(frms[frms > A.undb(-45)] ** 2)))
    speech_peak = float(np.max(np.abs(vo)))
    rng = np.random.default_rng(5)
    mus = music(dur, rng, plan.get("acts"))
    mus *= A.undb(A.db(speech_rms) - 15) / max(np.sqrt(np.mean(mus ** 2)), 1e-9)
    act = np.repeat(frms > A.undb(-45), fr)
    act = np.concatenate([act, np.zeros(N - len(act), dtype=bool)])
    mus *= A.onepole_lp(A.onepole_lp(np.where(act, A.undb(-3), 1.0), 6), 6)
    sfx = np.zeros(N)
    for c in plan["sfx"]:
        x, kind = cue(c["cue"], rng)
        if kind == "bed":
            g = A.undb(A.db(speech_rms) - (16 if c["cue"] in ("crowd", "projector") else 12)) / max(A.rms100_max(x), 1e-9)
        else:
            g = min(A.undb(A.db(speech_peak) - 8) / max(np.max(np.abs(x)), 1e-9), A.undb(A.db(speech_rms) - 6) / max(A.rms100_max(x), 1e-9))
        A.place(sfx, x * g, c["t"])
        print(f"  {c['t']:6.2f} s {c['cue']}")
    mix = vo + mus + sfx
    A.write_wav(out / "mix_premaster.wav", np.stack([mix, mix]))
    pre = out / "mix_premaster.wav"
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1:LRA=7:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    j = json.loads(meas[meas.rindex("{"): meas.rindex("}") + 1])
    flt = (f"loudnorm=I=-14:TP=-1:LRA=7:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
           f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", flt + ",aresample=48000", "-t", f"{dur}", str(out / "master.wav")], check=True)
    print("wrote", out / "master.wav")


if __name__ == "__main__":
    main(*sys.argv[1:])
