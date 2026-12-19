# Audio

`audio/build_short_audio.py <voice> <plan.json> <out-dir>` builds `out-dir/master.wav` from the voice, an original
synthesized bed and the plan's SFX cues. Everything is synthesized with numpy from fixed seeds (no samples, no library
tracks, nothing to license). Instruments and helpers live in `audio/synth.py` (Karplus-Strong pluck, mallet, bell,
sine sweep, one-pole filters, place/fade, rms100_max, write_wav, read_audio).

## Music by act (plan ACTS)
- `day`: a 124 bpm Am-F-G-E groove, sneaky off-beat plucks, a tiptoe riff, shaker; it stops with a falling pluck when
  the mood changes.
- `dusk`: a slow warm pad (Am-F-C-G) under the explanation.
- `sepia`: a sparse music box for a historical ending.
The bed sits ~15 dB under the speech RMS with a −3 dB duck while the voice speaks and a 0.5 s fade at the end.

## SFX cue library (cue() in build_short_audio.py)
slam (a stack on a table), cage (wire snaps + squeak), clang (metal lid), patter (a swarm of tiny feet, bed),
squeak-jump, loudspeaker (feedback + three-note chime), plop, tick (a card flip), crowd (murmur, bed), creak (+ a moth
flutter), snip (scissors), pops (babies popping out), rattle (wire cages), stamp, stampede (doors + rumble + claws, bed),
banner (cloth whoosh + gong), counter (accelerating mechanical counter + bell), projector (old film purr, bed).
synth.py also has ding, chomp, flip / flip-bell, jet-rumble, jet-roar, gust, gulp, boing, squeak, scream, zoom-off.
Add a cue by writing a function that returns `(signal, kind)`; kind `one-shot` is leveled to the voice peak −8 dB and
the loudest 100 ms ≥ 6 dB under the speech RMS; `bed` to ~12-16 dB under the speech RMS.

About 6-8 cues per 20 s, each on the exact word of its action. Two-pass loudnorm to −14 LUFS, −1 dBTP, LRA ≤ 7.
Nobody has listened to the synthesized sound in a render until the user does: say so, and ask them to check the voice
on any word the alignment cross-check flagged.
