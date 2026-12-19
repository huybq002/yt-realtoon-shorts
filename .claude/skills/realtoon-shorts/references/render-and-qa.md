# Render and QA (Windows and macOS)

All commands run from the project folder. `python` is `python3` on macOS; on Windows `npx` resolves to `npx.cmd`
(the scripts handle it). WebGL renders through ANGLE (`--gl=angle`) in Remotion's own headless Chrome (downloaded on
the first render, ~130 MB).

## Typecheck and stills
    npx tsc --noEmit -p .
    python <skill>/scripts/render.py . ExampleRat --stills 60,250,700,1600 out/check
Bundle once, then render stills from the bundle (`render.py` does this). Two `remotion still src/...` commands in
parallel both rebuild the bundle and their rspack caches race ("State lock mismatch", a panic). One GPU at a time:
`gpu_lock.py` wraps every render.

## Final render
    python <skill>/scripts/render.py . <Comp> out/audio/master.wav out/final
4 sub-frames per frame across a 180° shutter (`<Comp>Sub` at 120 fps), ffmpeg `tmix` averages them, then the master is
muxed and a 3.2 Mbps share copy (< 30 MB for a minute) is written. On an Apple-silicon Mac, 11 s took ~2 min and 56 s
~12 min at concurrency 6. On Windows, lower `--concurrency` if Chrome runs out of GPU memory.

## QA
    python <skill>/scripts/qa.py out/final/<Comp>.mp4 out/final/picture.mp4
| check | target |
|---|---|
| beats/min | 50-60 |
| still frames | 5-15 % |
| fast frames | ≤ 35 % |
| hard cuts | on impacts, ~1 per 8 s |
| flicker | spikes only at transitions, whips, impacts, spinning counters; no stride pattern |
| pixel L* | mean 40-52, p5 15-25, p95 ≤ 90 |
| loudness | −14 LUFS integrated, ≤ −1 dBTP |
Then look at the 2 fps contact sheet **muted**: does the story read from the picture and the painted tags alone?
Report the numbers, the weak spots, and what was not checked (e.g. flicker spikes not inspected one by one, audio not
listened to).
