# Voice and word timings

## Voice on ancavn.com (ElevenLabs, Giang)
Needs the user's own ancavn.com account, already signed in, in Chrome with Claude in Chrome connected. Never type a
password; credits are charged per character (1 character = 1 credit), so state the count before generating.
1. Open a new tab at `https://ancavn.com/app` (Text to Speech).
2. "Tên task (tên file tải về)": a short name without accents (e.g. `thuong_duoi_chuot`).
3. The text box: select all, delete, type the approved script. Check the character count shown.
4. Settings: provider **ElevenLabs**; voice: open the list, search "Giang", pick **Giang - Northern female Narrator**
   (several "Giang" voices exist; this one is the user's choice) and press **Sử dụng**; model **Eleven v3**; language
   **Vietnamese**; voice effects **Tự động**. The page may keep the previous voice: always check.
5. Press **Tạo** once. Confirm it started: credits drop by the character count and the **Lịch sử** tab shows the task
   "Đang xử lý" (don't press again: it would charge twice). Wait for "Hoàn thành" (~20-40 s).
6. The download button opens an OS save dialog the extension can't drive. Instead read the file URL from the page:
   `performance.getEntriesByType('resource')` lists `https://api.ancavn.com/audio/<id>.mp3`; download it with Python
   `urllib` or `curl -o` into the project's `vo/` folder. Check the duration (ffprobe) equals the one in Lịch sử.
7. Close the tab you opened. Files on ancavn are deleted after 48 h: keep the downloaded copy.

## Other voices
- The user's own recording or TTS file: convert to 16 kHz mono WAV for alignment (`ffmpeg -i in.mp3 -ar 16000 -ac 1 vo/voice.wav`);
  keep the original for the mix.
- A placeholder while the real voice is made: macOS `say -v Linh -r 215 -o vo/placeholder.aiff -f vo/script.txt`
  (Vietnamese); on Windows a Vietnamese system voice is usually not installed: ask the user for a file, or plan on
  a placeholder recorded on their phone. All plan times follow words, so swapping the voice later just re-times.

## Word timings (forced alignment)
`plan/align_vo.py` aligns YOUR script to the audio with CTC Viterbi on a Vietnamese wav2vec2 model
(`dragonSwing/wav2vec2-base-vietnamese`, Apache-2.0, downloaded from Hugging Face on first run), reads numbers the
way the voice said them, and cross-checks against a whisper.cpp JSON if given. Whisper alone drifted up to 0.5 s and
mis-heard words; alignment is exact to the script.

    <venv-python> plan/align_vo.py vo/voice.wav vo/script.txt vo/timings.json [vo/whisper/voice.json]

`<venv-python>` is `~/.cache/vo-align/.venv/bin/python` (macOS) or `%USERPROFILE%\.cache\vo-align\.venv\Scripts\python.exe`
(Windows). Optional whisper cross-check: `whisper-cli -m <ggml model> -l vi -f vo/voice.wav -ojf -ml 1 -sow -of vo/whisper/voice`.
Whisper often "hears" a homophone (trại/chạy) or skips a sentence; trust the aligner, but tell the user which words
to listen to. timings.json format: `{"turns":[{"turn":1,"words":[{"w":"Nếu","t":0.16,"end":0.32}, ...]}]}`.
