---
name: photoreal-3d-shorts
description: Làm video dọc 3D giải thích ngắn (1080×1920, 29,97 fps, 30–40 s) kiểu "nếu như / vì sao / hãy tưởng tượng" theo phong cách Phim 3D Zack D. Films — 3D bóng bẩy gần như ảnh thật (PBR, HDRI, DOF, bloom), lời đọc tiếng Việt bình tĩnh ~110 âm tiết, mọi cụm từ hiện thành đạo cụ có chữ tiếng Việt (bảng giá, lịch, hologram, bộ đếm số), whip-pan có motion blur thật, phụ đề tiếng Việt trắng Tahoma Bold 2–5 âm tiết ở 78% chiều cao. Render hoàn toàn bằng code three.js + Chrome headless + ffmpeg. Dùng khi người dùng muốn video kiểu Zack D. Films, "phim 3D giải thích", "video 3D kể chuyện" kiểu "Bạn sắp…", "Hãy tưởng tượng bạn… nhưng…", hành trình tỉ lệ kiểu "Nếu bạn lấy toàn bộ ___ rồi kéo thẳng ra…", hoặc nhắc tới "photoreal 3D shorts".
---

# Photoreal 3D Shorts (Phim 3D kiểu Zack D. Films)

Đặc tả đầy đủ nằm ở `STYLE_GUIDE.md` trong thư mục skill này. **Đọc toàn bộ file đó trước khi làm bất cứ việc gì** và làm đúng quy trình ở mục 1 (dừng lấy duyệt sau Bước 1 và Bước 3).

Claude tự làm mọi bước bằng code trên máy này. Các câu thoại mẫu trong bảng §2.2 (dịch từ video mẫu) chỉ để tham khảo nhịp, không chép lại.

## Đầu vào
- Chủ đề (hoặc "cho tôi ý tưởng" → Bước 1).
- Ngôn ngữ: **mặc định tiếng Việt** cho lời đọc, phụ đề và chữ trên đạo cụ. Kịch bản 100–120 âm tiết (~3,2–3,6 âm tiết/giây → 30–35 s), phụ đề 2–5 âm tiết. Thông số chi tiết ở khung "Ngôn ngữ mặc định" đầu `STYLE_GUIDE.md`. Chỉ làm tiếng Anh khi người dùng yêu cầu rõ.

## Tài nguyên trong skill
- `STYLE_GUIDE.md` — quy chuẩn đo từ 3 video mẫu (kịch bản, shot, transition, phụ đề, âm thanh, three.js, QA 11 điểm).
- `refs/` — 45 ảnh mẫu `01`–`45`. Mở ảnh liên quan trước khi dựng từng loại cảnh.
- Không dùng tên, logo, chữ "ZACK D." của tác giả gốc; gắn thương hiệu của người dùng (hỏi tên kênh nếu chưa biết).

## Công cụ trên máy
Đặt `S=~/.claude/skills/photoreal-3d-shorts`.
- Lần đầu chạy `bash $S/scripts/setup.sh`: cài `three`, `postprocessing`, `troika-three-text`, `puppeteer-core`, `@gltf-transform/cli` vào `$S/node_modules`, và nối venv mlx-whisper (mốc thời gian từng chữ) vào `~/.cache/photoreal-3d-shorts/venv`.
- Mỗi dự án: tạo thư mục riêng, symlink `node_modules` từ `$S` (`ln -s $S/node_modules $P/node_modules`), import three từ `node_modules/three/build/three.module.js` và addons từ `node_modules/three/examples/jsm/...` qua một importmap, phục vụ bằng một static server nhỏ của Node.
- Chrome: `puppeteer-core` trỏ tới `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (không tải Chromium), bật WebGL (`--use-angle=metal` hoặc mặc định), `preserveDrawingBuffer: true`.
- Giọng đọc: `python3 -m edge_tts --voice vi-VN-NamMinhNeural --text "..." --write-media vo.mp3` (giọng nữ `vi-VN-HoaiMyNeural`; hoặc file MP3 người dùng gửi). Mạng đôi khi trả file rỗng: kiểm tra bằng ffprobe, lỗi thì chạy lại.
- Mốc từng âm tiết: `~/.cache/photoreal-3d-shorts/venv/bin/python -I -c "import mlx_whisper; ..."` với `language="vi"`, `word_timestamps=True`, model `mlx-community/whisper-large-v3-turbo` (đã có sẵn trên máy). Ghép mốc thời gian về kịch bản gốc vì Whisper đổi số đọc thành chữ số.
- ffmpeg/ffprobe: ghép khung PNG → H.264 CRF 16, 30000/1001 fps, AAC 192k; trộn VO + nhạc (−12 dB) + SFX.
- Blender **không bắt buộc**: ưu tiên tải sẵn GLB (Poly Haven, Poly Pizza, Quaternius, Sketchfab CC0/CC-BY). Chỉ cần Blender/FBX2glTF khi phải đổi FBX (Mixamo) sang GLB — nếu máy không có thì báo người dùng cài `brew install --cask blender`.
- Mọi tài nguyên tải về ghi vào `CREDITS.md` của dự án.

## Tiết kiệm thời gian
- Render nền (`run_in_background`), không poll.
- Duyệt bằng ảnh lưới ghép nhiều khung (`ffmpeg ... scale=270:480,tile=6x3`) thay vì mở từng khung.
- Render thử vài ảnh tĩnh trước khi render đầy đủ.

## Deliverables: long video + Short teaser + publish kit (mandatory)

Every video produced with this skill ships as FOUR things, never just the long video:

1. `<topic>-long.mp4` - the full video.
2. `<topic>-short.mp4` - a 9:16, 20-40 s teaser whose only job is to make people want the long video.
3. `<topic>-publish.txt` - plain-text publish kit for YouTube (format below).
4. `<topic>-sources.md` - the source sheet (format below). Factual videos: mandatory. Pure fiction (lore, Roblox stories): one line saying the story is original fiction, plus credits for any real-world inspirations.

Build all three in the same run, from the same research dossier / script, so facts and credits stay consistent. Do the Short AFTER the long video is approved (it reuses its voice, look and assets), then the kit.

### Explainer craft rules (adopted from studying Kurzgesagt, Vox and Fern; see docs/research-vox-kurzgesagt-fern.md)
1. Claim table first. Before writing the script, list every factual claim (date, number, name, causal statement) with its source and a status: VERIFIED (read in the source text), SECONDARY (only in a summary or encyclopedia), DISPUTED, or LEGEND. Recompute every derived number (days between dates, ratios, percentages) instead of copying it.
2. Beat table before building: one row per script line or group: line -> what the viewer sees -> source of the visual. No beat without a visual that explains it.
3. Voice first, then time every graphic to the aligned words (already our method).
4. Default visual vocabulary for factual videos: map or diagram overlays, archival images with credits, primary-source quotes on screen, one data graphic per key number. No expert footage unless the user supplies it with rights.
5. One visual identity per series (palette, type, motion rules), written down in the skill; change world/structure per episode so the channel does not look templated.
6. Handmade feel is allowed: stepped (about 12 fps) motion for ink, stamps and cut-outs; smooth motion only for camera moves.
7. Reconstructions of real events are labelled "reconstruction" on screen; sensitive subjects (deaths, atrocities, living people) get a sources and dignity pass, no graphic imagery.
8. Corrections: keep a short changelog in the sources file and pin a correction comment if an error is found after publishing.

### Source sheet file (`<topic>-sources.md`)
```
# Sources - <title>
Status date: <date>. Method: <how claims were checked, and what was NOT checked>.
## Claim table
| # | Claim as spoken | Source (URL or document) | Status | How checked |
## Not verified / caveats
## Image, music and voice credits
## Changelog / corrections
```
Rules: a claim marked VERIFIED must have been read in the cited text, not recalled from memory; put the honest limits (for example "primary text not read") in the caveats; the description's SOURCES section links to this sheet's main sources.

### Short teaser rules
- Length 20-40 s (target 25-32 s), 1080x1920, 30 fps, same voice and visual identity as the long video so it reads as the same series. If the long video is already 9:16 short-form, make the teaser a different 20-40 s cut with its own hook instead of a trimmed copy.
- Structure: (1) hook in the first 2 s: a claim people believe or a number that surprises; (2) one correction / twist ("that's only half true"); (3) two or three hard facts shown as big on-screen graphics (counter, stamp, comparison bar, photo); (4) an OPEN LOOP: pose the real question and stop before answering it; (5) end card: full-video title + "Link below" + arrow.
- Never give the answer. The teaser must raise a question that only the long video answers.
- Facts in the Short must come from the same dossier as the long video (no new claims), and every number on screen must be spoken or labelled.
- Keep captions and key graphics inside the Shorts safe zone: nothing important in the top ~150 px, the bottom ~350 px or the right ~120 px (platform UI covers them). Word-by-word captions, large (about 60-70 px at 1080 wide).
- Own audio: voice + original music bed ducked under the voice + a few short hit/thump effects on stamps. Loudness about -15 to -16 LUFS.
- Review before delivery like the long video: render 12-16 stills across the timeline, check overlaps and the safe zone, run the flicker check, measure loudness, and say honestly what was and was not checked (you cannot hear audio).

### Publish kit file (`<topic>-publish.txt`)
One UTF-8 text file, written in the audience's language, with these sections in this order:

```
=== LONG VIDEO ===
TITLE (primary): <=70 chars, curiosity + keyword
TITLE (alternatives): 2-3 more
DESCRIPTION:
<2-3 line hook that repeats the open question>
<what the viewer will learn, 2-3 lines>
CHAPTERS (first at 0:00, at least 3, taken from the real beat timings):
0:00 ...
SOURCES & RESEARCH: <short honest note + list of main sources>
IMAGE / MUSIC / VOICE CREDITS: <licences; mention synthetic voice if used>
<call to action question for comments>
TAGS: comma-separated, <=500 characters total, most specific first
HASHTAGS: 3-5 (the first three show above the title)

=== SHORT ===
TITLE: <=60 chars, ends with a question or a cliff-hanger
DESCRIPTION: 1-2 lines + link to the long video + #Shorts
TAGS / HASHTAGS:
LINK TO LONG VIDEO: <paste the URL after upload; also set it as "Related video" in YouTube Studio>

=== PINNED COMMENT (long video) ===
<a question that invites a specific answer, plus the source list link or the next-topic poll>

=== PINNED COMMENT (Short) ===
<one line + the long-video link>

=== CHECKLIST BEFORE PUBLISHING ===
- [ ] chapter times checked against the final video
- [ ] source sheet attached and every VERIFIED claim really checked
- [ ] image licences/artists verified on the source pages
- [ ] statistics re-checked against primary sources
- [ ] synthetic-voice / altered-content disclosure set in YouTube Studio if it applies
- [ ] Short's "Related video" points to the long video
```

Rules for the kit: never invent facts, numbers or quotes that are not in the dossier; do not put personal data of the user in it; chapter times must come from the real alignment data, not guesses; keep titles honest (no promise the video does not keep).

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
