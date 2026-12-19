// Fonts (wait for them so no frame ever shows the fallback font) and motion-blur timing.
import React, { useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/** VOICE-OVER LANGUAGE: set once per project; it picks the caption and painted-tag font.
 *   "en" -> Poppins (the default look; it has no Vietnamese diacritics)
 *   "vi" -> Be Vietnam Pro (the same heavy geometric feel, full Vietnamese: ă â đ ê ô ơ ư and every tone mark)
 * Both are SIL OFL 1.1 (public/fonts/OFL-*.txt). */
export const VO_LANG = "en" as "en" | "vi";
const FONTS = {
  en: { family: "Poppins", files: [["fonts/Poppins-ExtraBold.ttf", "800"], ["fonts/Poppins-Bold.ttf", "700"]] },
  vi: { family: "Be Vietnam Pro", files: [["fonts/BeVietnamPro-ExtraBold.ttf", "800"], ["fonts/BeVietnamPro-Bold.ttf", "700"]] },
} as const;
export const UI_FONT: string = FONTS[VO_LANG].family;

let fontsP: Promise<void> | null = null;
const loadFonts = () => {
  if (!fontsP)
    fontsP = Promise.all(
      FONTS[VO_LANG].files.map(([f, w]) =>
        new FontFace(UI_FONT, `url(${staticFile(f)})`, { weight: w })
          .load()
          .then((x) => {
            document.fonts.add(x);
          })
          .catch(() => undefined),
      ),
    ).then(() => undefined);
  return fontsP;
};
export const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  React.useEffect(() => {
    loadFonts().then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [h]);
  return ready;
};

/** MOTION BLUR. Register a second composition at SUB × fps with SUB × frames. Sub-frame k of output frame n is drawn at
 * frame position n + ((k + 0.5) / SUB) · shutter − shutter / 2 (shutter 0.5 = 180°). Key captions to n, not to the
 * sub-time, so text stays sharp. Then average with ffmpeg:
 *   ffmpeg -i sub.mp4 -vf "tmix=frames=4:weights='1 1 1 1',select='eq(mod(n\,4)\,3)',setpts=N/30/TB" -r 30 out.mp4 */
export const SUB = 4;
export const subFrame = (g: number, sub = SUB, shutter = 0.5) => {
  const n = Math.floor(g / sub);
  const k = g % sub;
  return { n, fp: Math.max(0, n + ((k + 0.5) / sub) * shutter - shutter / 2) };
};
