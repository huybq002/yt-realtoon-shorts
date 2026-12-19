# Camera and pacing

## What the reference measured (a popular 60 s 3D story Short) vs our first toon Short
| | reference | our first Short | realtoon target |
|---|---|---|---|
| beats/min | 50.5 | 57.8 | 50-58 |
| setup length (mean) | 2.0 s | 1.8 s | 2-3.5 s |
| hard cuts | 7 (on impacts) | 0 | ~1 per 8 s, on impacts only |
| camera locked | 27 % | 50 % | < 30 % (drift 3°/s) |
| camera move length (median / p90) | 0.40 / 0.95 s | 0.28 / 0.51 s | 0.4-1.3 s |
| abrupt speed changes (p95) | 6.3 px | 9.2 px | smooth eases |
| still (analyzer) / fast | 13 % / 34 % | 11 % / 26 % | 5-15 % / ≤ 35 % |
| lightness L* mean (p5-p95) | 46 (20-67) | 70 (53-84) | 40-52 (15-25 to ≤ 90) |
| VO pauses > 0.25 s | 0 | 11 | keep pauses short |

The cadence was not the gap. The gaps were: **something happens in every setup** (a crash, a growth, a slam, a
flip), **the camera follows that motion** instead of moving because a word came, **transitions through an object**
(into an eye, through a window, a dust ring), **lens variety with depth** (ground level with foreground, aerial, POV,
extreme close-up, over the shoulder), **real contrast** and **a mood shift for the explanation** (day → dusk → old photo).

## Beats
A beat is a setup change or a camera move, anchored to a word (6 frames early) or to a word + offset (exact). Moves:
PUSH, PULL, MACRO, PUNCH (fast), CRANE_UP/DOWN, DOLLY_L/R, TILT_UP/DOWN, ORBIT_L/R (fast), WHIP (pan), SHAKE (impact
only), any with `to: "<lens>"` to land exactly on a named framing. Use `to` for big reframes, `frac/side/up/deg` for
small ones. Beats inside a setup must not overlap (the planner warns).

## Transitions (in the example's layersAt)
- `cut`: on an impact or a sound (a cage slams, a loudspeaker crackles, a stamp). About one per 8 s.
- `whip`: a tilt with blur, 5 frames out and 5 in, when the action leads the eye up/down (a rat runs up a pole).
- `push-through`: punch in, blur, land with a small pull (most setup changes).
- `dissolve`: 0.47 s cross-fade for a jump in time or mood (the explanation at dusk, the 1902 ending).

## Framing rules
- Faces at 35-48 % of the height, captions at 70 %: never a caption over a face.
- Key signs and tags whole in frame (the tally, the notice, the banner): reframe or move the camera back.
- Never put the camera inside a house body (they run 8 m deep behind the facades) or behind a prop.
- Check the lens with numbers before rendering when it matters: project the head, the sign corners and the props
  through the candidate lens (pos, look, fov, 9:16) and search positions until the face sits at 0.40-0.48 and the
  sign fits with margins (a 30-line numpy search did it in the example).
- A high wide shot needs readable movers: lanes of rats, bigger than real, with contact shadows.
