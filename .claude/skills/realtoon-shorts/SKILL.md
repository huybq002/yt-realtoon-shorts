---
name: realtoon-shorts
description: Make vertical 3D explainer/story Shorts (TikTok, Reels, YouTube Shorts) with simple toon characters in a near-realistic set (PBR textures, HDRI light, CC0 Poly Haven props), word-anchored camera beats, motion blur, synthesized music and SFX, burned-in captions, a -14 LUFS master and QA - in Remotion + three.js, on Windows or macOS. Vietnamese-first (Be Vietnam Pro captions, ElevenLabs "Giang" voice on ancavn.com, Vietnamese forced alignment) and English works too. Use it whenever the user wants a 3D cartoon or animated Short from a script or a voice-over, wants to remake the quality or pacing of a reference Short with an original story, asks for a "video hoạt hình 3D", "video ngắn", "short dọc", a story about a real phenomenon or a historical event told with cartoon characters, or wants to continue a realtoon-shorts project - even if they never name the skill.
---

# realtoon-shorts: original 3D Shorts with a near-realistic set

This is the full workflow that produced "Thưởng đuôi chuột" (the worked example in `templates/project/src/example/`):
a 55 s vertical Short about the cobra effect, told with a toon character, Vi, in a near-realistic Hà Nội street. It
grew from the inkbeat-shorts toon engine (MIT, included) plus what a frame-by-frame analysis of a popular reference
Short showed: the quality comes from **an action in every setup**, **a camera that follows that action**, **a
detailed realistic set with contrast**, and **a tight, continuous voice-over**. Details live in `references/`:

- [story-and-script.md](references/story-and-script.md): the original-story formula, the script, its length
- [voice-and-timings.md](references/voice-and-timings.md): ancavn.com / ElevenLabs Giang, placeholders, forced alignment
- [camera-and-pacing.md](references/camera-and-pacing.md): the grammar measured on the reference, beats, transitions, lenses
- [realistic-set.md](references/realistic-set.md): PBR, HDRI, Poly Haven props, contrast, readability of small things
- [audio.md](references/audio.md): music by act, the SFX synth library, leveling, loudness
- [render-and-qa.md](references/render-and-qa.md): commands for Windows and macOS, motion blur, QA targets
- [pitfalls.md](references/pitfalls.md): every bug we hit and its fix (read before debugging anything)

`scripts/` (Python 3, paths as arguments, Windows and macOS): `check_setup.py`, `new_project.py`, `fetch_polyhaven.py`,
`render.py`, `qa.py`, plus the inkbeat QA tools `analyze_pacing.py`, `flicker.py`, `gpu_lock.py`. The project template
(`templates/project/`) holds the engine, the realistic layer (`src/real/`), the example, the planner
(`plan/plan_story.py`), the aligner (`plan/align_vo.py`) and the audio builder (`audio/build_short_audio.py`).

## Ground rules (they came from rejected renders and from the user)
- **Original stories only.** A reference video is for measuring pacing, light and camera grammar, never for copying its
  plot, characters, gags, designs or sets, even with names or places swapped. If asked to remake one "the same", say
  so and offer an original story with the same structure (see story-and-script.md).
- **The length follows the voice-over:** the picture ends ~0.7 s after the last word. A length in the request is a
  target for the script, not a reason to pad with wordless scenes.
- **Caption font by voice language:** Vietnamese VO → `VO_LANG = "vi"` (Be Vietnam Pro); English → `"en"` (Poppins).
- **No real brands, logos or banknote art;** invented shop names; generic notes and vehicles.
- **Stop for the user at the plan, at the look-dev stills and at the first preview** unless told to run straight through.
  Tell them honestly what still looks weak after every render.

## 1. Setup (once per machine)
Run `python <skill>/scripts/check_setup.py --aligner`. It prints what is missing and the install command for that OS
(winget on Windows, Homebrew on macOS). Installers that need a password are run by the user; guide them, don't enter
passwords. The aligner venv lives in `~/.cache/vo-align/.venv` (torch, transformers, soundfile, numpy).

## 2. New project
`python <skill>/scripts/new_project.py <folder> --lang vi` copies the template (never overwriting the user's files),
runs `npm ci`, and downloads the CC0 assets listed in `src/real/assets.json` (~70 MB) into `public/ph/`. Render
`ExampleRat` stills to confirm the machine renders the realistic layer (render-and-qa.md).

## 3. Story, script, voice, word timings
1. Write the script with the formula in story-and-script.md (hook paradox → escalation ×3 → twist → the real
   explanation → a callback ending). Size it for the target length: Vietnamese TTS reads ~2.9-3.6 syllables/s.
   Show it to the user to approve before any voice is made.
2. Voice: the user's file, or ancavn.com → ElevenLabs → **Giang - Northern female Narrator**, Eleven v3, Vietnamese,
   through Claude in Chrome on the user's own signed-in account (voice-and-timings.md). A system voice can stand in
   while the real one is made (`say -v Linh` on macOS); every time in the plan is anchored to words, so swapping the
   voice later re-times everything.
3. Word timings: `plan/align_vo.py` (CTC forced alignment of YOUR script to the audio, Vietnamese wav2vec2), checked
   against whisper.cpp when available. Write `vo/timings.json`; show the user the first words with their times.

## 4. Plan (word-anchored; never type a second)
Copy `plan/plan_story.py` to `plan/<story>.py`, replace ACTS, SHOTS, BEATS, TAGS and SFX with anchors to words of the
voice-over, and run it: it writes `src/<story>/plan.gen.ts`, `plan.json` and `PLAN.md` and prints the stats.
Targets (camera-and-pacing.md): ~50-58 beats/min, fast ≤ 35 %, still 5-15 %, hard cuts only on impacts, every setup
with an action, moves 0.4-1.3 s. A setup every ~2-3.5 s. Show PLAN.md to the user.

## 5. Build the set, props, cast and acting
Start from the example (`src/example/`): `Pho.tsx` (layout constants and toon props), `RealPho.tsx` (the PBR street,
houses, wires, bikes, the real rat with a tailless variant), `Props2.tsx` (story props), `RatShort.tsx` (lenses,
transitions, acting, the world per setup, moods). Make a new folder for each story and register its two compositions
(`<Comp>`, `<Comp>Sub`) in `src/Root.tsx`. Rules that made the difference (realistic-set.md):
- the set in PBR (`pbr()`, `tiledBox()` so tiles keep real size), Poly Haven models for props, the HDRI for light,
  **no ink lines on the set** (outline off in the mood); the toon cast keeps its own inverted-hull ink;
- contrast: a strong warm key, little sky fill, dark lift; aim for pixel L* mean 40-52, p5 15-25;
- small hero things (rats, money, tails) must read at phone size: chunkier than real, a contact shadow, lanes of
  movers instead of scattered ones, lifted with a little emissive on dark ground;
- characters face the lens 3/4, faces at 35-48 % height (captions sit at 70 %), key signs whole in frame.

## 6. Look-dev stills, then fix
Render 10-16 stills across the story (`scripts/render.py ... --stills`), put them in one contact strip, and look for:
cropped heads and signs, captions over faces, the camera inside a wall, objects inside other objects, unreadable small
things, wrong model orientation, too dark or washed out. Fix and re-render only the frames that changed.

## 7. Audio
`audio/build_short_audio.py <voice> src/<story>/plan.json out/audio`: an original synthesized bed per act (a groove for
the day, a pad for the explanation, a music box for a historical ending), each SFX cue of the plan synthesized and
leveled against the voice (peak ≤ voice peak −8 dB, loudest 100 ms ≥ 6 dB under speech RMS), two-pass loudnorm to
−14 LUFS / −1 dBTP. A new cue needs a synth in `cue()` (audio.md lists the library).

## 8. Render, QA, deliver
`scripts/render.py <project> <Comp> <master.wav> <out>`: bundle, 4× sub-frame render under the GPU lock, tmix motion
blur, mux, a <30 MB share copy. Then `scripts/qa.py <final.mp4> <picture.mp4>` and look at the contact sheet muted.
Report the numbers against their targets, list what still looks weak, and send the share copy (SendUserFile limit:
30 MB). Offer the next step; don't start large changes unasked.

## Ba giai đoạn: Dựng, Fix, Done

Trạng thái video nằm trong `STATE.md` ở thư mục dự án video: giai đoạn hiện tại, thể loại, quyết định đã chốt, việc tiếp theo, và các bài học chờ ghi. Session mới thì đọc file này trước, nếu có.

`<the-loai>` là tên ngắn không dấu của thể loại video (ví dụ `lich-su`, `dong-vat`, `khoa-hoc`). Bài học của mỗi thể loại nằm trong `references/lessons/<the-loai>.md` của thư mục skill này.

1. **Dựng**: xác định thể loại, đọc đúng file bài học của thể loại đó (nếu đã có), rồi làm theo quy trình của skill.
2. **Fix**: sửa theo phản hồi. Mỗi lần người dùng chê hoặc duyệt một cải tiến, ghi ngay một dòng vào mục bài học chờ trong `STATE.md`.
3. **Done** (chỉ khi người dùng nói đã xong):
   - Gộp các bài học chờ vào `references/lessons/<the-loai>.md`. Mỗi bài 1-2 dòng: triệu chứng, cách làm đúng, lý do. Bài trùng thì sửa bài cũ, bài sai thì xóa. Bài đưa được vào code hoặc template của skill thì sửa ở đó, không ghi chữ.
   - Lỗi kỹ thuật dùng chung mọi thể loại thì ghi vào `references/pitfalls.md`.
   - Commit riêng phần skill nếu thư mục skill nằm trong git.
   - Báo cho người dùng các bài đã ghi. Chỉ sau khi ghi và commit thành công mới bảo người dùng xóa session (`/clear`, hoặc xóa trong app). Không tự xóa file video hay dự án.
