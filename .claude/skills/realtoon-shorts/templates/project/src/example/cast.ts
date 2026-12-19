// Example cast (Vi, a neighbor); from "Vi và chiếc máy bay", all inside the starter's one character family (char/family.ts).
//   vi     : the hero, a young adult contestant: a bob of black hair, a teal shirt, denim (stands apart from the pink elder)
//   rival  : the other contestant: a block torso, a khaki vest, a crop and a mustache (reads at a glance as "not Vi")
//   kid    : a spectator in a cap (the cap blows off in the plane's gust)   -> CAST.kid
//   elder  : a spectator with glasses                                       -> CAST.elder
import { CAST } from "../inkbeat/char/cast";
import type { CharacterSpec } from "../inkbeat/char/Character3D";
import { CLOTH, HAIR, SKIN } from "../inkbeat/char/family";

export const VI = {
  height: 1.62,
  build: { torso: "barrel", torsoWidth: 0.98, headScale: 1.03, limb: 0.94 },
  look: {
    skin: SKIN.light,
    outfit: "shirt",
    colors: { top: CLOTH.teal, inner: CLOTH.cream, bottom: CLOTH.denim, shoes: CLOTH.brick, accent: CLOTH.mustard },
    hair: "bob",
    hairColor: HAIR.black,
    face: { nose: "button", blush: 0.45, lash: true, brow: 1.05, eyeColor: "#2a1d1a" },
    seed: 11,
  },
} satisfies CharacterSpec;

export const RIVAL = {
  height: 1.76,
  build: { torso: "block", torsoWidth: 1.06 },
  look: {
    skin: SKIN.tan,
    outfit: "vest",
    colors: { top: CLOTH.khaki, inner: CLOTH.cobalt, bottom: CLOTH.charcoal, shoes: CLOTH.chestnut, accent: CLOTH.brass },
    hair: "crop",
    hairColor: HAIR.espresso,
    mustache: true,
    face: { nose: "hook", blush: 0.2, brow: 1.25 },
    seed: 5,
  },
} satisfies CharacterSpec;

export const VI_CAST = { vi: VI, rival: RIVAL, kid: CAST.kid, elder: CAST.elder };
