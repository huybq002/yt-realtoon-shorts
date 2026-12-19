# Pitfalls we hit, and the fixes

| symptom | cause | fix |
|---|---|---|
| render crashes "Cannot read properties of undefined (reading 'x')" at one setup | a word past the plan's end returned Infinity; `smooth(Infinity-0.5, Infinity, t)` gave NaN poses | guard with `Number.isFinite(T)` before using a word time |
| rspack panic "State lock mismatch" | several `remotion still src/...` in parallel, each bundling | bundle once, render stills from `build/` |
| the rats ran tail first | the model's nose is its local +z | rotate by +π/2, check a close still |
| tailless rats still had tails | `material.clippingPlanes` did not survive the post pipeline | remove the tail triangles from the geometry at load |
| a rat on a stack sank into it | the stack was scaled 1.6×, the rat sat at the unscaled top | place props on the scaled top |
| a crowd of rats was invisible from 9 m | a slim dark model on dark asphalt | wider body, contact shadow, emissive lift, lanes |
| the camera showed a wall | the lens sat inside a house body (8 m deep) | keep lenses in the street volume |
| the wire bundle crossed the hero's face | wires at head height in front of the balcony | raise the wires above the head |
| a sign cropped at the top, captions over the face | lens look point too low / too close | numeric lens search: face 0.40-0.48, sign inside 4-34 % |
| the picture washed out, then too dark | exposure + grade tuned by eye | measure pixel L* and tune to the targets |
| Whisper heard "chạy" for "trại", skipped a sentence | Whisper on TTS audio | trust the forced alignment; ask the user to listen |
| a sphere-with-ring bag read as a kettlebell | primitive props | use a real model (trashbag) |
| captions in Vietnamese broke into boxes | Poppins has no Vietnamese diacritics | VO_LANG "vi" (Be Vietnam Pro) |
| a 20 s video with a 10 s voice | the length in the request was padded with wordless scenes | the length follows the VO + 0.7 s |
| files > 30 MB did not reach the phone | SendUserFile limit | send the share copy |
| a red pole across the day shots | a story prop (the rolled banner) was drawn in every setup | draw a prop only in the setups that need it; scan wide shots for strays |
| screen "flicker": every other frame shows a different camera, frames torn into two halves (flicker.py reports 100+ spikes, no stride) | software GL (SwiftShader/`--gl=swangle`, any machine without a GPU, e.g. a Linux container) with `--concurrency` > 1: tabs capture frames mid-draw | on a machine with no GPU render with `--concurrency 1` and check with `flicker.py` (40 frames: 1 spike at concurrency 1, 17 at 2, ~60 % of frames at 4) |
