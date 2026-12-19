// "Thưởng đuôi chuột" (an original Short: the cobra effect, after the real 1902 Hà Nội rat bounty), the whole
// ~55 s story on the Giang voice-over. Driven by src/rat/plan.gen.ts (setups, beats, words). Camera grammar from the sample analysis: an
// action in every setup with the camera following it, moves of 0.5-1.3 s, drift that never stops (3°/s), hard cuts
// only on an impact. Every frame is a pure function of the frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Character3D, headOf } from "../inkbeat/char/Character3D";
import type { CharacterSpec, Pose } from "../inkbeat/char/Character3D";
import { CAST } from "../inkbeat/char/cast";
import { CLOTH, HAIR, SKIN } from "../inkbeat/char/family";
import { Captions, makeChunks } from "../inkbeat/core/captions";
import type { Word } from "../inkbeat/core/captions";
import { CastLight } from "../inkbeat/core/castLight";
import { subFrame, useFonts } from "../inkbeat/core/frame";
import { handWorld } from "../inkbeat/core/ik";
import { moodOf } from "../inkbeat/core/moods";
import { aim, poseAt, withShake } from "../inkbeat/core/rig";
import type { Beat, BeatPrm, Cam } from "../inkbeat/core/rig";
import { View } from "../inkbeat/core/View";
import type { V3 } from "../inkbeat/types";
import { RIVAL, VI } from "./cast";
import { BEATS, CAPTIONS_UNTIL, DURATION, FPS, SHOTS, WORDS } from "./plan.gen";
import { BALCONY_Y, Cage, CashStack, DESK, DESK_H, MANHOLE, NOTICE, Note, POLE, Tail, VI_BALCONY, wireAt } from "./Pho";
import type { RatState } from "./Pho";
import { RealDesk, RealLoudspeaker, RealNoticeBoard, RealRat, RealStreet } from "./RealPho";
import { CityEnv, ClipOn, Model, useRealAssets } from "../real/real";
import { Banner, BANNER, CASHBOX, CashBox, FARM, FARM_SLOTS, FarmSet, FallingTails, HuyStamp, Moth, OLD_SIGN, OldSign, Scissors, TALLY, TailBag, TailHeap, TallyBoard } from "./Props2";

export const RAT_FRAMES = DURATION;
const F = 1 / FPS;
const BG = "#1a1220";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const smooth = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const mixV = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const hash = (i: number, k = 0) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// ------------------------------------------------------------------ words
const W = (word: string, nth = 1) => {
  let k = 0;
  for (const w of WORDS as unknown as [string, number, number][]) {
    if (w[0].normalize("NFC").toLowerCase().replace(/[.,!?…:]/g, "") === word && ++k === nth) return w[1];
  }
  return Infinity; // a word past the preview's end: its action never starts
};
const T_TIEN = W("tiền");
const T_CHUOT = W("chuột");
const T_BAT = W("bắt");
const T_PHO = W("phố");
const T_DAY = W("đầy");
const T_DAYLA = W("đây");
const T_VI = W("vi");
const T_PHUONG = W("phường");
const T_NEN = W("nên");
const T_TREO = W("treo");
const T_DUOI = W("đuôi");
const T_LEN = W("lên");
const T_MUOI = W("mười");
const T_NAM2 = W("năm", 2);
const T_NAM3 = W("năm", 3);
const T_HET = W("hết");
const T_CAT = W("cắt");
const T_THA1 = W("thả");
const T_DE = W("đẻ");
const T_HUY = W("hủy");
const T_THE = W("thế");
const T_THA2 = W("thả", 2);
const T_HIEU = W("hiệu");
const T_LAM = W("làm");
const T_DO = W("đó");
const T_CHU = W("chứ");

// ------------------------------------------------------------------ cast
const OFFICIAL: CharacterSpec = {
  height: 1.68,
  build: { torso: "block", torsoWidth: 1.0 },
  look: {
    skin: SKIN.tan,
    outfit: "shirt",
    colors: { top: CLOTH.sage, inner: CLOTH.cream, bottom: CLOTH.charcoal, shoes: CLOTH.chestnut, accent: CLOTH.brass },
    hair: "crop",
    hairColor: HAIR.black,
    glasses: true,
    face: { nose: "button", blush: 0.2, brow: 1.2 },
    seed: 21,
  },
};
const VI_DESK: V3 = [DESK[0] + 0.95, DESK[1], DESK[2] + 0.45];
const VI_DESK_YAW = -1.25;
const OFF_POS: V3 = [NOTICE[0] - 0.95, DESK[1], NOTICE[2] + 0.6];
const TRAY: V3 = [DESK[0] + 0.38, DESK[1] + DESK_H + 0.03, DESK[2] + 0.06];
const CASH: V3 = [DESK[0] - 0.12, DESK[1] + DESK_H, DESK[2] + 0.1];
const VI_HEAD_BAL = headOf(VI_BALCONY, VI.height, VI.build);
const VI_HEAD_DESK = headOf(VI_DESK, VI.height, VI.build);

// ------------------------------------------------------------------ lenses
const L: Record<string, Cam> = {
  // S01: low over the desk top, the cash stack at ~42%, the street beyond
  desk: aim([CASH[0] + 0.45, CASH[1] + 0.8, CASH[2] + 1.15], [CASH[0], CASH[1] + 0.05, CASH[2]], 46, 0.44),
  // S02: on the asphalt (28 cm up), the manhole 2.5 m away, the far facades behind
  manhole: aim([MANHOLE[0] - 0.9, 0.22, MANHOLE[2] + 1.6], [MANHOLE[0], 0.3, MANHOLE[2]], 74, 0.5),
  // S03: mid-street at balcony height, first on the wire left of Vi, then (WHIP to) on Vi
  balcony: aim([-1.9, 4.4, 1.6], wireAt(-2.6), 46, 0.42),
  balconyVi: aim([-1.4, 4.3, 1.8], [VI_HEAD_BAL[0], VI_HEAD_BAL[1] - 0.2, VI_HEAD_BAL[2]], 46, 0.42),
  // S03 crane target: high over the street, rats everywhere
  streetHigh: aim([3.0, 8.6, 3.9], [-0.6, 0.6, -2.3], 64, 0.5),
  // S04: the notice board, then (PULL to) the desk with Vi and the official
  notice: aim([NOTICE[0] + 1.25, 1.8, NOTICE[2] + 3.0], [NOTICE[0] - 0.15, NOTICE[1] + 0.02, NOTICE[2]], 46, 0.4),
  deskWide: aim([DESK[0] + 1.0, 2.2, DESK[2] + 4.6], [DESK[0] - 0.55, 1.15, DESK[2] - 0.2], 64, 0.42),
  // S05: the tray, Vi's hands and the tally board behind
  tally: aim([DESK[0] - 0.7, 1.85, DESK[2] + 2.6], [DESK[0] + 0.75, 1.2, DESK[2] - 0.2], 52, 0.42),
  // S06: from the street, the queue along the sidewalk toward the desk
  queue: aim([-1.6, 1.55, 0.6], [-4.4, 1.15, -3.7], 52, 0.46),
  // S07: above the desk, the mountain of tails
  heap: aim([DESK[0] - 0.4, 2.3, DESK[2] + 3.0], [DESK[0] + 0.7, 1.05, DESK[2] - 0.2], 56, 0.48),
  // S08: close on the cash box
  cashbox: aim([CASHBOX[0] + 0.25, CASHBOX[1] + 0.42, CASHBOX[2] + 0.62], [CASHBOX[0], CASHBOX[1] + 0.06, CASHBOX[2]], 44, 0.46),
  // S09: low in the street, rats streaming past
  streetLow: aim([-1.0, 0.3, 1.9], [1.6, 0.25, -0.6], 66, 0.5),
  // S10: at rat height, a slow parade of tailless rats crossing the frame
  ratMacro: aim([0.3, 0.16, 1.15], [0.3, 0.1, -0.2], 42, 0.52),
  // S11: the neighbor on the near sidewalk (behind his house), facing us
  alley: aim([-0.95, 1.45, 1.9], [-1.15, 1.2, 4.2], 50, 0.4),
  // S12/S14: the rat farm; the pull reveals all of it; the crane rises over the street
  farm: aim([FARM[0] + 0.3, 1.35, FARM[2] + 1.9], [FARM[0], 1.1, FARM[2] - 0.2], 50, 0.45),
  farmWide: aim([FARM[0] + 0.5, 1.7, FARM[2] + 3.6], [FARM[0], 1.0, FARM[2] - 0.2], 60, 0.45),
  farm2: aim([FARM[0] - 0.4, 1.5, FARM[2] + 3.0], [FARM[0], 0.9, FARM[2] - 0.2], 58, 0.45),
  farmHigh: aim([13.4, 8.2, 4.2], [7.0, 0.3, -1.0], 66, 0.5),
  // S15: down the street at dusk toward the banner
  banner: aim([-9.6, 1.7, 0.4], [BANNER[0], 4.4, BANNER[2]], 54, 0.4),
  // S16: the tally numbers close, then (PULL to) the swarmed desk
  tallyClose: aim([TALLY[0] + 0.2, 1.5, TALLY[2] + 1.05], [TALLY[0], 1.36, TALLY[2]], 40, 0.4),
  deskSwarm: aim([DESK[0] + 1.3, 2.0, DESK[2] + 3.8], [DESK[0] + 0.4, 1.0, DESK[2]], 58, 0.45),
  // S17: the old street and its enamel sign
  sepia: aim([2.2, 1.7, 2.4], [OLD_SIGN[0], OLD_SIGN[1] - 0.1, OLD_SIGN[2]], 54, 0.4),
};
const SHOT_LENS: Record<string, Cam> = {
  S01: L.desk, S02: L.manhole, S03: L.balcony, S04: L.notice, S05: L.tally, S06: L.queue, S07: L.heap, S08: L.cashbox, S09: L.streetLow,
  S10: L.ratMacro, S11: L.alley, S12: L.farm, S13: L.notice, S14: L.farm2, S15: L.banner, S16: L.tallyClose, S17: L.sepia,
};
const SHOT_BLUR: Record<string, number> = { S01: 2.2, S02: 0.8, S03: 1.2, S04: 1.4, S05: 1.6, S06: 1.2, S07: 1.2, S08: 2.4, S09: 1.0, S10: 2.6, S11: 1.6, S12: 1.4, S13: 1.4, S14: 1.0, S15: 0.8, S16: 2.0, S17: 0.8 };

type PlanBeat = { t: number; move: string; dur: number; shot: string; prm: Record<string, unknown> };
type PlanShot = { id: string; t: number; end: number; trans: string; lens: string };
const PB = BEATS as unknown as PlanBeat[];
const PS = SHOTS as unknown as PlanShot[];
const beatsOf: Record<string, { beats: Beat[]; prms: BeatPrm[] }> = {};
for (const s of PS) {
  const bs = PB.filter((b) => b.shot === s.id);
  beatsOf[s.id] = {
    beats: bs.map((b) => ({ t: b.t, move: b.move, dur: b.dur })),
    prms: bs.map((b) => {
      const { to, ...rest } = b.prm as { to?: string } & BeatPrm;
      return { ...rest, dur: b.dur, to: to ? L[to] : undefined };
    }),
  };
}
// the WHIP of S03 lands on Vi (a named target, so the pan ends exactly on her)
for (const p of beatsOf.S03?.prms ?? []) if (p.pan !== undefined) Object.assign(p, { to: L.balconyVi });
const camOf = (shot: PlanShot, t: number): Cam => {
  const { beats, prms } = beatsOf[shot.id];
  const p = poseAt(SHOT_LENS[shot.id], beats, shot.t, t, prms, { arc: 3 });
  const c = withShake(p, p.shake * 0.6);
  return { ...c, pos: [c.pos[0], Math.max(0.08, c.pos[1]), c.pos[2]] };
};

// ------------------------------------------------------------------ transitions: cut, whip, push-through, dissolve
type Layer = { shot: PlanShot; cam: Cam; blurPx: number; opacity: number };
const D2R = Math.PI / 180;
const tilt = (c: Cam, deg: number): Cam => {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const h = Math.hypot(d[0], d[2]);
  const L0 = Math.hypot(h, d[1]);
  const el = clamp(Math.atan2(d[1], h) + deg * D2R, -1.45, 1.45);
  return { ...c, look: [c.pos[0] + (d[0] / h) * Math.cos(el) * L0, c.pos[1] + Math.sin(el) * L0, c.pos[2] + (d[2] / h) * Math.cos(el) * L0] };
};
const zoom = (c: Cam, k: number): Cam => ({ ...c, fov: c.fov * k });
const DISSOLVE = 0.47;
const layersAt = (t: number): Layer[] => {
  let i = 0;
  while (i + 1 < PS.length && PS[i + 1].t <= t + 1e-6) i++;
  const cur = PS[i];
  const next = PS[i + 1];
  let cam = camOf(cur, t);
  let blurPx = 0;
  const since = (t - cur.t) / F;
  if (cur.trans === "whip" && since < 5) {
    const w = clamp(since / 5);
    cam = tilt(cam, -40 * (1 - w) * (1 - w));
    blurPx = 14 * (1 - w);
  } else if (cur.trans === "push-through" && since < 8) {
    const w = ease(clamp(since / 8));
    cam = zoom(cam, lerp(0.86, 1, w));
    blurPx = 10 * (1 - w);
  }
  if (next) {
    const until = (next.t - t) / F;
    if (next.trans === "whip" && until <= 5) {
      const u = clamp((5 - until) / 5);
      cam = tilt(cam, 40 * u * u);
      blurPx = Math.max(blurPx, 14 * u);
    } else if (next.trans === "push-through" && until <= 6) {
      const u = ease(clamp((6 - until) / 3));
      cam = zoom(cam, lerp(1, 0.72, u));
      blurPx = Math.max(blurPx, 10 * u);
      if (until <= 3) {
        const v = clamp((3 - until) / 3);
        return [
          { shot: next, cam: zoom(camOf(next, t), 0.86), blurPx: 10, opacity: 1 },
          { shot: cur, cam, blurPx, opacity: 1 - v },
        ];
      }
    } else if (next.trans === "dissolve" && next.t - t <= DISSOLVE) {
      // a slow cross-dissolve for the time and mood jumps (the explanation, then 1902)
      const v = ease(clamp(1 - (next.t - t) / DISSOLVE));
      return [
        { shot: next, cam: camOf(next, t), blurPx: 0, opacity: 1 },
        { shot: cur, cam, blurPx, opacity: 1 - v },
      ];
    }
  }
  return [{ shot: cur, cam, blurPx, opacity: 1 }];
};

// ------------------------------------------------------------------ the action
/** S01: the stack of notes drops and slams down on "tiền", with a small bounce; three notes flutter off */
const cashY = (t: number) => {
  const t0 = T_TIEN - 0.28;
  if (t < t0) return 0.55;
  if (t < T_TIEN) return 0.55 * (1 - ((t - t0) / (T_TIEN - t0)) ** 2);
  const u = t - T_TIEN;
  return u < 0.16 ? 0.025 * Math.sin((Math.PI * u) / 0.16) : 0;
};
const notes = (t: number) =>
  t < T_TIEN
    ? []
    : [0, 1, 2].map((i) => {
        const u = t - T_TIEN;
        const dir = [-1, 0.4, 1][i];
        return { p: [CASH[0] + dir * 0.35 * Math.min(u, 1.2), CASH[1] + 0.06 + 0.5 * u - 0.45 * u * u - 0.06 * Math.sin(u * 7 + i), CASH[2] + 0.12 * u * (i - 1)] as V3, r: [u * (2 + i), u * 1.3, Math.sin(u * 6 + i) * 0.6] as V3, alive: u < 1.4 };
      }).filter((n) => n.alive && n.p[1] > CASH[1] - 0.05);
/** S01: the desk rat runs out from behind the stack and climbs on top; the cage drops over it on "bắt" */
const DESK_RAT_S = 0.75;
const deskRat = (t: number): RatState | null => {
  const t0 = T_CHUOT - 0.55;
  if (t < t0) return null;
  const top: V3 = [CASH[0] + 0.01, CASH[1] + 0.108, CASH[2]]; // the (1.6x) stack's fanned top
  const start: V3 = [CASH[0] + 0.45, CASH[1], CASH[2] - 0.25];
  const u = clamp((t - t0) / 0.55);
  const p = u < 1 ? mixV(start, top, ease(u)) : top;
  const lift = u < 1 ? 0.05 * Math.sin(Math.PI * u) : 0;
  const caught = t > T_BAT;
  return { p: [p[0], p[1] + lift, p[2]], yaw: u < 1 ? Math.atan2(-(top[2] - start[2]), top[0] - start[0]) : 0.6 + 0.4 * Math.sin(t * 9), phase: u < 1 ? t * 30 : caught ? t * 40 : t * 4, s: DESK_RAT_S, scared: caught ? 1 : 0 };
};
const cageY = (t: number) => {
  const t0 = T_BAT - 0.2;
  if (t < t0) return 0.9;
  if (t < T_BAT) return 0.9 * (1 - ((t - t0) / 0.2) ** 2);
  return 0;
};

/** S02: the manhole cover rattles on "phố", then blows off on "đầy" */
const coverAt = (t: number): { p: V3; r: V3 } => {
  const base: V3 = [MANHOLE[0], 0.02, MANHOLE[2]];
  if (t < T_PHO) return { p: base, r: [0, 0, 0] };
  if (t < T_DAY - 0.04) {
    const k = Math.max(0, Math.sin((t - T_PHO) * 38)) * 0.03 * (1 + (t - T_PHO));
    return { p: [base[0], base[1] + k, base[2]], r: [0.05 * Math.sin(t * 31), 0, 0.05 * Math.cos(t * 27)] };
  }
  const u = t - (T_DAY - 0.04);
  return { p: [base[0] - 0.6 * u, base[1] + 7.5 * u - 4.9 * u * u, base[2] + 0.9 * u], r: [u * 9, u * 2, u * 5] };
};
/** S02: the flood out of the manhole, mostly toward the lens and sideways */
const floodRats = (t: number): RatState[] => {
  const out: RatState[] = [];
  for (let i = 0; i < 46; i++) {
    const t0 = T_DAY + 0.02 + i * 0.022;
    const u = t - t0;
    if (u < 0) continue;
    const a = (hash(i, 1) - 0.5) * 2.4 + 1.9; // radians from +x, centered toward the lens side (+z, -x)
    const sp = 2.3 + 1.4 * hash(i, 2);
    const jump = u < 0.18 ? 0.22 * Math.sin((Math.PI * u) / 0.18) : 0;
    const d = sp * u;
    const p: V3 = [MANHOLE[0] + Math.cos(a) * d, 0.0 + jump, MANHOLE[2] + Math.sin(a) * d];
    if (Math.abs(p[2]) > 3.2 || d > 9) continue;
    out.push({ p, yaw: -a, phase: d * 13 + i, s: 1.2 + 0.3 * hash(i, 3) });
  }
  return out;
};

/** S03: the wire rat: along the wire toward Vi, a leap down over her feet, then off along the balcony */
const wireRat = (t: number): RatState | null => {
  const t0 = T_DAYLA - 0.45;
  const tLeap = T_VI - 0.28;
  if (t < t0) return null;
  if (t < tLeap) {
    const x = lerp(-3.6, VI_BALCONY[0] - 0.9, ease(clamp((t - t0) / (tLeap - t0))));
    return { p: wireAt(x), yaw: 0, phase: t * 32, s: 1.4 };
  }
  const u = clamp((t - tLeap) / 0.5);
  const a = wireAt(VI_BALCONY[0] - 0.9);
  const b: V3 = [VI_BALCONY[0] + 0.25, BALCONY_Y + 0.02, VI_BALCONY[2] + 0.25];
  if (u < 1) {
    const p = mixV(a, b, u);
    return { p: [p[0], p[1] + 0.9 * Math.sin(Math.PI * u) * (1 - u * 0.4), p[2]], yaw: -0.5, phase: t * 10, s: 1.4 };
  }
  const v = t - (tLeap + 0.5);
  return { p: [b[0] + 2.6 * v, b[1], b[2] + 0.05 * Math.sin(v * 20)], yaw: 0, phase: t * 34, s: 1.4 };
};
/** S03 wide: the street full of rats (streams on the asphalt and sidewalks, some on bikes, the cart, the wires) */
const streetRats = (t: number): RatState[] => {
  const out: RatState[] = [];
  // conga lines of rats (they read as a swarm from above; scattered single rats vanished on the asphalt)
  const lanes = [[-2.4, 1, 2.6], [-1.5, -1, 2.2], [-0.4, 1, 3.0], [0.7, -1, 2.4], [1.8, 1, 2.8], [2.6, -1, 2.1], [-3.5, 1, 1.9], [-4.3, -1, 1.6]];
  lanes.forEach(([z0, dir, sp], k) => {
    for (let i = 0; i < 16; i++) {
      const x = ((((hash(k, 3) * 18 + dir * sp * t - dir * i * 0.42) % 18) + 18) % 18) - 9;
      const z = z0 + 0.12 * Math.sin(t * 3 + i * 1.3 + k);
      out.push({ p: [x, z < -3.05 ? 0.12 : 0, z], yaw: dir > 0 ? 0 : Math.PI, phase: sp * t * 13 + i * 1.7 + k, s: 1.7 });
    }
  });
  // squatters: on bike seats, on the bánh mì cart, on the wires
  [[-1.6, 0.92, -4.2], [2.6, 0.92, -4.3], [6.3, 1.54, -3.5], [6.6, 1.54, -3.6], [5.2, 0.92, -4.1]].forEach((p, i) =>
    out.push({ p: p as V3, yaw: Math.sin(t * 2 + i) * 0.8, phase: t * 3 + i, s: 1.15 }),
  );
  for (let i = 0; i < 5; i++) {
    const x = ((((i * 3.1 + 1.9 * t) % 16) + 16) % 16) - 8;
    out.push({ p: wireAt(x), yaw: 0, phase: t * 25 + i, s: 1.2 });
  }
  return out;
};

// ------------------------------------------------------------------ acting
type Act = { pose: Pose; face: React.ComponentProps<typeof Character3D>["face"]; hold?: "mug" | null; faceCam: boolean; yaw: number };
const viBalcony = (t: number): Act => {
  const jump = smooth(T_VI - 0.2, T_VI - 0.02, t) * (1 - smooth(T_VI + 0.25, T_VI + 0.55, t));
  if (t < T_VI - 0.25) {
    // sipping her coffee, then she notices the rat coming along the wire
    const notice = smooth(T_DAYLA, T_DAYLA + 0.3, t);
    return { pose: { armL: [12, 40], armR: [30, 112], armRFwd: 60, headNod: -10 * notice, headYaw: 30 * notice }, face: { eyes: notice > 0.5 ? "wide" : "half", mouth: notice > 0.5 ? "o" : "smile", brows: "raised" }, hold: "mug", faceCam: false, yaw: 0.25 };
  }
  if (t < T_PHUONG) {
    return { pose: { armL: [lerp(12, 130, jump), lerp(40, 70, jump)], armR: [lerp(30, 120, jump), lerp(112, 70, jump)], armRFwd: 40, bob: 45 * jump, headNod: 8 * jump }, face: { eyes: "wide", mouth: "yell", brows: "raised", blink: false }, hold: "mug", faceCam: true, yaw: 0.25 };
  }
  // angry: shakes her fist at the street
  const sh = Math.sin(t * 2 * Math.PI * 3);
  return { pose: { armL: [12, 40], armR: [96 + 10 * sh, 120], armRFwd: 50, headNod: 10, lean: 6 }, face: { eyes: "angry", mouth: "yell", brows: "angry" }, hold: null, faceCam: false, yaw: 0.1 };
};
const viDesk = (t: number): { act: Act; hand: V3; tail: V3 | null } => {
  const reach = Number.isFinite(T_DUOI) ? ease(smooth(T_DUOI - 0.5, T_DUOI, t)) : 0; // past the preview: no reach
  const pose: Pose = { armL: [12, 40], armR: [lerp(30, 64, reach), lerp(100, 40, reach)], armRFwd: lerp(60, 82, reach), headNod: lerp(0, 18, reach) };
  const hand = handWorld({ position: VI_DESK, yaw: VI_DESK_YAW, height: VI.height, pose, side: "R", build: VI.build });
  let tail: V3 | null = [hand[0], hand[1] - 0.12, hand[2]];
  if (t > T_LEN - 0.12) {
    const u = clamp((t - (T_LEN - 0.12)) / 0.12);
    tail = mixV([hand[0], hand[1] - 0.12, hand[2]], [TRAY[0], TRAY[1] + 0.005, TRAY[2]], u * u);
  }
  return { act: { pose, face: { eyes: "half", mouth: "smirk", brows: "raised" }, hold: null, faceCam: true, yaw: VI_DESK_YAW }, hand, tail };
};
const officialAct = (t: number): Act => {
  const slap = smooth(T_TREO - 0.25, T_TREO + 0.02, t);
  const back = smooth(T_TREO + 0.5, T_TREO + 0.9, t);
  return { pose: { armL: [12, 30], armR: [lerp(20, 100, slap * (1 - back)), lerp(30, 20, slap)], armRFwd: 80, headNod: 4 }, face: { eyes: "open", mouth: back > 0.5 ? "smile" : "flat", brows: "neutral" }, hold: null, faceCam: false, yaw: lerp(2.1, 0.5, back) };
};

// ------------------------------------------------------------------ the rest of the story
/** the tally board's number as the voice counts (10, 500, 5.000, then spinning up on "làm ra con số đó") */
const tallyAt = (t: number): { count: string; flip: number } => {
  const steps: [number, string][] = [[T_MUOI, "10"], [T_NAM2, "500"], [T_NAM3, "5.000"]];
  let count = "0";
  let flip = 0;
  for (const [ts, c] of steps) {
    if (t >= ts - 0.1) count = c;
    const d = t - (ts - 0.1);
    if (d >= -0.12 && d < 0.12) flip = 0.5 + d / 0.24;
  }
  if (t >= T_LAM - 0.05) {
    // the spin: 5.000 to 99.999 in the time of "làm ra con số đó", then it sticks
    const u = clamp((t - (T_LAM - 0.05)) / Math.max(0.3, T_DO + 0.3 - T_LAM));
    const v = Math.round(5000 + (99999 - 5000) * u * u);
    count = v.toLocaleString("de-DE");
  }
  return { count, flip: clamp(flip) };
};
const T = Object.fromEntries(PS.map((x) => [x.id, x.t])) as Record<string, number>;
const RATS_ON_DESK: V3[] = [[DESK[0] - 0.4, DESK[1] + DESK_H, DESK[2] + 0.12], [DESK[0] + 0.2, DESK[1] + DESK_H, DESK[2] - 0.15], [DESK[0] + 0.5, DESK[1] + DESK_H, DESK[2] + 0.15], [CASHBOX[0], CASHBOX[1] + 0.1, CASHBOX[2]]];
/** S10: a slow parade of tailless rats crossing at rat height */
const macroRats = (t: number): RatState[] =>
  Array.from({ length: 6 }, (_, i) => {
    const x = -1.4 + ((t - T.S10) * 0.55 + i * 0.5) % 3.2;
    return { p: [x, 0, -0.05 + 0.18 * Math.sin(i * 2.1)] as V3, yaw: 0, phase: t * 16 + i * 1.3, s: 1.2 };
  });
/** S11: the neighbor holds a rat by the scruff, snips, lets go; it dives into a box; the babies tumble out */
const NEIGHBOR_ALLEY: V3 = [-1.5, 0.12, 4.25];
const BOX_ALLEY: V3 = [-0.85, 0.12, 3.75];
const alleyRat = (t: number): (RatState & { held?: boolean }) | null => {
  if (t < T_THA1 - 0.05) return { p: [NEIGHBOR_ALLEY[0] + 0.05, 1.08, NEIGHBOR_ALLEY[2] - 0.42], yaw: -Math.PI / 2, phase: t * 6, s: 1.7, held: true, scared: 1 };
  const u = t - (T_THA1 - 0.05);
  if (u < 0.3) return { p: [NEIGHBOR_ALLEY[0] + 0.32 + 0.2 * u, 1.05 - 10 * u * u, NEIGHBOR_ALLEY[2] - 0.32], yaw: 0.3, phase: t * 20, s: 1.1 };
  const v = u - 0.3;
  const p: V3 = [lerp(NEIGHBOR_ALLEY[0] + 0.38, BOX_ALLEY[0], clamp(v / 0.7)), 0.12, lerp(NEIGHBOR_ALLEY[2] - 0.32, BOX_ALLEY[2] + 0.2, clamp(v / 0.7))];
  return v > 0.75 ? null : { p, yaw: Math.atan2(-(BOX_ALLEY[2] - NEIGHBOR_ALLEY[2]), BOX_ALLEY[0] - NEIGHBOR_ALLEY[0]), phase: t * 32, s: 1.1 };
};
const babies = (t: number): RatState[] =>
  Array.from({ length: 9 }, (_, i) => {
    const u = t - (T_DE - 0.05) - i * 0.07;
    if (u < 0) return null;
    const a = -0.6 + i * 0.32;
    const d = 0.9 * u;
    const hop = u < 0.35 ? 0.25 * Math.sin((Math.PI * u) / 0.35) : 0;
    return { p: [BOX_ALLEY[0] + Math.cos(a) * d * 1.3, 0.12 + 0.55 * Math.max(0, 1 - u / 0.45) + hop, BOX_ALLEY[2] - Math.sin(a) * d] as V3, yaw: a, phase: t * 30 + i, s: 0.6 };
  }).filter(Boolean) as RatState[];
/** the farm: rats in every cage, then the doors fly open and they pour out */
const farmDoors = (t: number) => FARM_SLOTS.map((_, i) => ease(clamp((t - (T_THA2 - 0.25 + 0.03 * i)) / 0.25)));
const farmRats = (t: number): RatState[] => {
  const out: RatState[] = [];
  FARM_SLOTS.forEach((c, i) => {
    for (let k = 0; k < 2; k++) {
      const t0 = T_THA2 - 0.1 + 0.03 * i + 0.12 * k;
      const u = t - t0;
      if (u < 0) {
        out.push({ p: [c[0] - 0.12 + 0.24 * k + 0.04 * Math.sin(t * 5 + i), c[1] + 0.02, c[2] + 0.02 * Math.cos(t * 4 + k)], yaw: Math.sin(t * 2 + i + k) * 1.2, phase: t * 8 + i, s: 0.95 });
      } else {
        // out of the door, down to the floor and away toward the street (+z, then -x)
        const fall = Math.max(0, c[1] - 0.12 - 4 * u * u);
        const d = 2.6 * u;
        const p: V3 = [c[0] - 0.12 + 0.24 * k - Math.max(0, d - 1.2) * 0.9, 0.12 + fall, c[2] + 0.3 + Math.min(d, 1.2) * 2.2];
        if (p[0] > FARM[0] - 9) out.push({ p, yaw: d < 1.2 ? -Math.PI / 2 : Math.PI, phase: t * 30 + i * 2 + k, s: 1.0 });
      }
    }
  });
  return out;
};
/** the rat tide down the street after the farm opens (dense lanes, all going -x) */
const tideRats = (t: number): RatState[] => {
  const out: RatState[] = [];
  const u = clamp((t - T_THA2) / 1.2);
  for (let k = 0; k < 10; k++) {
    for (let i = 0; i < 18; i++) {
      const x = 14 - (t - T_THA2) * (3.2 + 0.3 * (k % 3)) * 1 - i * 0.45 + 2 * hash(k, i);
      if (x > 15 || x < -10) continue;
      const z = -2.8 + k * 0.6 + 0.15 * Math.sin(t * 3 + i);
      if (hash(k * 31 + i, 9) > u + 0.2) continue;
      out.push({ p: [x, z < -3.05 ? 0.12 : 0, z], yaw: Math.PI, phase: t * 40 + i + k, s: 1.6 });
    }
  }
  return out;
};

// ------------------------------------------------------------------ the world at time t
const World: React.FC<{ t: number; cam: Cam; shot: string }> = ({ t, cam, shot }) => {
  const cv = coverAt(t);
  const dr = deskRat(t);
  const wr = wireRat(t);
  const vb = viBalcony(t);
  const vd = viDesk(t);
  const off = officialAct(t);
  const old = shot === "S17";
  const atDesk = ["S04", "S05", "S06", "S07", "S08", "S13", "S16"].includes(shot);
  const rats: (RatState & { noTail?: boolean; cut?: number })[] =
    shot === "S02" ? floodRats(t) : shot === "S03" || shot === "S09" ? streetRats(t).map((r) => ({ ...r, noTail: shot === "S09", cut: 0.0 })) : shot === "S10" ? macroRats(t).map((r) => ({ ...r, noTail: true, cut: 0.0 })) : shot === "S14" ? [...farmRats(t), ...tideRats(t)] : shot === "S12" ? farmRats(t) : shot === "S15" ? streetRats(t).filter((_, i) => i % 6 === 0) : shot === "S17" ? streetRats(t).filter((_, i) => i % 9 === 0) : [];
  const tally = tallyAt(t);
  const heapGrow = shot === "S07" ? 0.35 + 0.65 * ease(clamp((t - T.S07) / 1.4)) : shot === "S08" || shot === "S13" || shot === "S16" ? 1 : 0;
  const ar = shot === "S11" ? alleyRat(t) : null;
  const stamp = t < T_HUY - 0.03 ? 0 : clamp((t - (T_HUY - 0.03)) / 0.12);
  return (
    <>
      <RealStreet old={old} />
      {old ? <OldSign /> : null}
      {!old ? (
        <>
          <RealDesk />
          <RealNoticeBoard stick={t < T_TREO - 0.04 ? 0 : clamp((t - (T_TREO - 0.04)) / 0.16)} />
          <RealLoudspeaker p={[POLE[0], 6.5, POLE[2]]} kick={t > T_NEN - 0.15 && t < T_NEN + 0.8 ? Math.abs(Math.sin(t * 40)) : 0} />
          <TallyBoard count={tally.count} flip={tally.flip} />
          <FarmSet door={shot === "S14" ? farmDoors(t) : FARM_SLOTS.map(() => 0)} />
          {/* only in its own setup: rolled up, its rod read as a stray red pole in the day shots */}
          {shot === "S15" ? <Banner unroll={t < T_HIEU - 0.1 ? 0 : ease(clamp((t - (T_HIEU - 0.1)) / 0.6))} /> : null}
          <HuyStamp p={[NOTICE[0], NOTICE[1] - 0.02, NOTICE[2] + 0.09]} k={stamp} />
        </>
      ) : null}
      {shot === "S01" || shot === "S02" || shot === "S03" || shot === "S04" ? (
        <>
          <group position={[CASH[0], CASH[1] + cashY(t), CASH[2]]} scale={1.6}>
            <CashStack p={[0, 0, 0]} yaw={0.25} n={14} />
          </group>
          {notes(t).map((n, i) => (
            <Note key={i} p={n.p} r={n.r} />
          ))}
          {dr ? <RealRat {...dr} /> : null}
          <Cage p={[CASH[0], CASH[1] + cageY(t), CASH[2]]} s={1.15} />
        </>
      ) : null}
      {atDesk ? <CashBox open={shot === "S08" ? ease(clamp((t - (T_HET - 0.35)) / 0.35)) : 0} /> : null}
      {shot === "S08" ? <Moth t={t} t0={T_HET - 0.05} /> : null}
      {/* the tails: the tray, the growing heap, the ten that fall in on "mười" */}
      {atDesk ? <TailHeap p={[DESK[0] + (shot === "S08" ? 0.5 : 0.38), DESK[1] + DESK_H + 0.02, DESK[2] + 0.06]} n={heapGrow > 0 ? 520 : 14} r={heapGrow > 0 ? (shot === "S08" ? 0.32 : 0.75) : 0.12} h={heapGrow > 0 ? 0.95 * heapGrow : 0.04} grow={1} spill={heapGrow > 0 && shot !== "S08" ? 0.2 : 0} /> : null}
      {shot === "S05" ? <FallingTails a={[VI_DESK[0] - 0.35, DESK[1] + DESK_H + 0.45, VI_DESK[2] - 0.3]} b={[DESK[0] + 0.38, DESK[1] + DESK_H + 0.05, DESK[2] + 0.06]} t={t} t0={T_MUOI - 0.2} n={10} /> : null}
      {/* the manhole cover */}
      <group position={cv.p} rotation={cv.r}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.04, 32]} />
          <meshStandardMaterial color="#4a4a52" roughness={0.45} metalness={0.85} />
        </mesh>
      </group>
      {rats.map((r, i) => (
        <RealRat key={i} {...r} />
      ))}
      {shot === "S16" ? RATS_ON_DESK.map((p, i) => <RealRat key={`d${i}`} p={p} yaw={Math.sin(t * 1.5 + i) * 1.4} phase={t * 6 + i} s={1} />) : null}
      {shot === "S11" ? (
        <>
          <Model name="cardboard_box_01" p={BOX_ALLEY} r={[0, 0.5, 0]} s={1.5} />
          {ar ? (
            ar.held ? (
              <group position={ar.p} rotation={[0.25, 0, -Math.PI / 2]}>
                <RealRat p={[0, 0, 0]} yaw={0} phase={ar.phase} s={1.7} scared={1} noTail={t > T_CAT} />
              </group>
            ) : (
              <RealRat {...ar} noTail cut={0.0} />
            )
          ) : null}
          {babies(t).map((r, i) => (
            <RealRat key={`b${i}`} {...r} />
          ))}
          <group scale={2.4} position={[NEIGHBOR_ALLEY[0] + 0.05, 0.86, NEIGHBOR_ALLEY[2] - 0.5]}>
            <Scissors p={[0, 0, 0]} r={[0, Math.PI, 1.2]} snip={smooth(T_CAT - 0.12, T_CAT, t) * (1 - smooth(T_CAT + 0.2, T_CAT + 0.4, t))} />
          </group>
          {/* the snipped tail drops into a bag of tails at his feet */}
          {t > T_CAT ? <FallingTails a={[NEIGHBOR_ALLEY[0] + 0.05, 0.85, NEIGHBOR_ALLEY[2] - 0.45]} b={[NEIGHBOR_ALLEY[0] - 0.35, 0.25, NEIGHBOR_ALLEY[2] - 0.25]} t={t} t0={T_CAT} n={1} dur={0.35} /> : null}
          <TailBag p={[NEIGHBOR_ALLEY[0] - 0.35, 0.24, NEIGHBOR_ALLEY[2] - 0.2]} c="#e8e4dc" />
        </>
      ) : null}
      {shot === "S03" ? (
        <>
          {wr ? <RealRat {...wr} /> : null}
          <Character3D {...VI} position={VI_BALCONY} yaw={vb.yaw} t={t} face={vb.face} pose={vb.pose} hold={vb.hold} faceCamera={vb.faceCam ? cam.pos : undefined} faceCameraAmount={0.5} />
        </>
      ) : null}
      {shot === "S14" ? <Character3D {...VI} position={VI_BALCONY} yaw={0.3} t={t} face={{ eyes: "wide", mouth: "yell", brows: "worried" }} pose={{ armL: [140, 60], armR: [140, 60], headNod: 20 }} /> : null}
      {shot === "S04" ? (
        <>
          <Character3D {...VI} position={VI_DESK} yaw={vd.act.yaw} t={t} face={vd.act.face} pose={vd.act.pose} faceCamera={cam.pos} faceCameraAmount={0.25} />
          {[-0.012, 0.012].map((dz) => (
            <mesh key={dz} position={[vd.hand[0], vd.hand[1] - 0.06, vd.hand[2] + dz]} rotation={[0, 0, 0.08]}>
              <cylinderGeometry args={[0.004, 0.006, 0.24, 6]} />
              <meshStandardMaterial color="#c8945a" roughness={0.6} />
            </mesh>
          ))}
          {vd.tail ? <group position={vd.tail} rotation={[0, 0, -1.3]} scale={1.5}><Tail p={[0, 0, 0]} yaw={0} /></group> : null}
          <Character3D {...OFFICIAL} position={OFF_POS} yaw={off.yaw} t={t + 0.6} face={off.face} pose={off.pose} />
        </>
      ) : null}
      {shot === "S05" ? (
        <>
          <Character3D {...VI} position={VI_DESK} yaw={VI_DESK_YAW} t={t} face={{ eyes: "closed", mouth: "grin", brows: "raised" }} pose={{ armL: [40, 80], armLFwd: 70, armR: [60, 50], armRFwd: 80, headNod: 12 }} faceCamera={cam.pos} faceCameraAmount={0.3} />
          <TailBag p={[VI_DESK[0] - 0.4, DESK[1] + DESK_H + 0.42, VI_DESK[2] - 0.3]} c="#3a8a4a" />
          <Character3D {...OFFICIAL} position={[DESK[0] - 0.2, DESK[1], DESK[2] - 0.6]} yaw={0.2} t={t + 0.6} face={{ eyes: "open", mouth: "smile", brows: "raised" }} pose={{ armL: [20, 60], armLFwd: 50, armR: [20, 60], armRFwd: 50 }} faceCamera={cam.pos} faceCameraAmount={0.4} />
        </>
      ) : null}
      {shot === "S06" ? <Queue t={t} /> : null}
      {shot === "S07" || shot === "S08" || shot === "S13" || shot === "S16" ? (
        <Character3D
          {...OFFICIAL}
          position={shot === "S13" ? [NOTICE[0] - 0.85, DESK[1], NOTICE[2] + 0.6] : [DESK[0] - 0.2, DESK[1], DESK[2] - 0.6]}
          yaw={shot === "S13" ? (t > T_HUY - 0.4 ? 2.1 : 0.5) : 0.2}
          t={t + 0.6}
          face={shot === "S13" ? { eyes: "wide", mouth: "yell", brows: "worried", sweat: true } : shot === "S08" ? { eyes: "wide", mouth: "o", brows: "worried", sweat: true } : shot === "S16" ? { eyes: "half", mouth: "frown", brows: "worried" } : { eyes: "wide", mouth: "o", brows: "raised", sweat: true }}
          pose={shot === "S13" ? (t > T_HUY - 0.4 ? { armL: [12, 30], armR: [lerp(40, 100, smooth(T_HUY - 0.3, T_HUY, t)), 20], armRFwd: 80 } : { armL: [150, 60], armR: [150, 60], bob: 6 * Math.abs(Math.sin(t * 12)) }) : shot === "S08" ? { armL: [30, 90], armLFwd: 70, armR: [30, 90], armRFwd: 70, headNod: 18 } : { armL: [60, 40], armR: [60, 40], armLFwd: 30, armRFwd: 30 }}
          faceCamera={shot === "S13" && t > T_HUY - 0.4 ? undefined : cam.pos}
          faceCameraAmount={0.35}
        />
      ) : null}
      {shot === "S16" ? <Character3D {...VI} position={[TALLY[0] - 0.8, DESK[1], TALLY[2] + 0.6]} yaw={0.5} t={t} face={{ eyes: "half", mouth: "flat", brows: "raised" }} pose={{ armL: [50, 100], armLFwd: 20, armR: [50, 100], armRFwd: 20, headTilt: 10 }} faceCamera={cam.pos} faceCameraAmount={0.6} /> : null}
      {shot === "S11" ? (
        <Character3D {...RIVAL} position={NEIGHBOR_ALLEY} yaw={Math.PI} t={t} face={t < T_THA1 ? { eyes: "squint", mouth: "smirk", brows: "angry" } : { eyes: "closed", mouth: "grin", brows: "raised" }} pose={{ armL: [40, 80], armLFwd: 70, armR: [44, 90], armRFwd: 70, headNod: 14 }} faceCamera={cam.pos} faceCameraAmount={0.3} />
      ) : null}
      {shot === "S12" || shot === "S14" ? (
        <Character3D {...RIVAL} position={[FARM[0] + 1.0, FARM[1], FARM[2] + 1.0]} yaw={shot === "S14" && t > T_THE ? -2.6 : -0.4} t={t} face={shot === "S14" ? { eyes: "closed", mouth: "grin", brows: "raised" } : { eyes: "half", mouth: "smirk", brows: "raised" }} pose={shot === "S14" ? { armL: [150, 30], armR: [lerp(40, 120, smooth(T_THE, T_THA2, t)), 40], armRFwd: 60 } : { armL: [40, 110], armLFwd: -10, armR: [40, 110], armRFwd: -10, lean: -3 }} faceCamera={shot === "S12" ? cam.pos : undefined} faceCameraAmount={0.4} />
      ) : null}
      {shot === "S15" ? <Character3D {...VI} position={[-3.6, 0, -0.4]} yaw={Math.PI / 2} t={t} face={{ eyes: "wide", mouth: "o", brows: "raised" }} pose={{ armL: [12, 30], armR: [12, 30], headNod: -26 }} /> : null}
      {shot === "S03" || shot === "S04" ? <Character3D {...CAST.kid} position={[-4.35, 0.39, -3.6]} yaw={0.4} t={t + 0.8} face={{ eyes: "wide", mouth: "yell", brows: "raised" }} pose={{ armL: [150, 30], armR: [150, 30], bob: 3 * Math.abs(Math.sin(t * 9)) }} /> : null}
      <ClipOn />
    </>
  );
};

/** S06: the whole street queues at the desk with bags and baskets of tails */
const QUEUE: { spec: CharacterSpec; x: number; bag: string }[] = [
  { spec: CAST.elder, x: -5.0, bag: "#e8e4dc" },
  { spec: CAST.kid, x: -4.25, bag: "#2f6fd0" },
  { spec: CAST.adult, x: -3.45, bag: "#d23a3a" },
  { spec: RIVAL, x: -2.55, bag: "#3a8a4a" },
  { spec: VI, x: -1.7, bag: "#e8b830" },
];
const Queue: React.FC<{ t: number }> = ({ t }) => (
  <>
    {QUEUE.map((q, i) => {
      const pos: V3 = [q.x, DESK[1], -3.55 + 0.08 * Math.sin(i * 2)];
      const shuffle = Math.sin(t * 2.4 + i) * 2;
      const pose: Pose = { armL: [14, 30], armR: [26, 70], armRFwd: 40, headNod: shuffle, bob: 2 * Math.abs(Math.sin(t * 3 + i)) };
      const hand = handWorld({ position: pos, yaw: -Math.PI / 2, height: q.spec.height, pose, side: "R", build: q.spec.build });
      return (
        <group key={i}>
          <Character3D {...q.spec} position={pos} yaw={-Math.PI / 2 + 0.25} t={t + i * 0.4} face={{ eyes: i === 3 ? "squint" : "open", mouth: i === 3 ? "smirk" : "smile", brows: "raised" }} pose={pose} />
          <TailBag p={[hand[0], hand[1] - 0.14, hand[2]]} c={q.bag} />
        </group>
      );
    })}
    <Character3D {...OFFICIAL} position={[DESK[0] - 0.2, DESK[1], DESK[2] - 0.6]} yaw={0.4} t={t + 0.6} face={{ eyes: "wide", mouth: "o", brows: "raised" }} pose={{ armL: [30, 60], armLFwd: 50, armR: [30, 60], armRFwd: 50 }} />
  </>
);

const FOCUS: Record<string, V3> = {
  S01: CASH, S02: [MANHOLE[0], 0.3, MANHOLE[2]], S03: VI_HEAD_BAL, S04: [NOTICE[0], NOTICE[1], NOTICE[2]], S05: [DESK[0] + 0.4, DESK[1] + DESK_H + 0.1, DESK[2]],
  S06: [-3.6, 1.3, -3.6], S07: [DESK[0] + 0.38, DESK[1] + DESK_H + 0.4, DESK[2]], S08: CASHBOX, S09: [1.0, 0.2, -0.4], S10: [0.3, 0.1, -0.1], S11: [-1.4, 1.1, 4.0],
  S12: [FARM[0], 1.0, FARM[2]], S13: [NOTICE[0], NOTICE[1], NOTICE[2]], S14: [FARM[0], 1.0, FARM[2]], S15: [BANNER[0], 4.6, BANNER[2]], S16: [TALLY[0], 1.33, TALLY[2]], S17: OLD_SIGN,
};
// the realistic set has no ink lines (the cast keeps its own inverted-hull ink); a touch more contrast
const DAY0 = moodOf("day");
// a hard Hà Nội afternoon: a stronger, warmer sun, much less sky fill in the shade, darker blacks (the sample's
// contrast: L* p5 ~20 vs ~52 in the first realistic pass)
const DAY = {
  ...DAY0,
  lights: {
    ...DAY0.lights,
    hemi: { ...DAY0.lights.hemi, intensity: 0.6 },
    key: { ...DAY0.lights.key, color: "#ffe6c0", intensity: 6.2 },
    fill: { ...DAY0.lights.fill, intensity: 0.22 },
  },
  fog: { ...DAY0.fog, density: 0.0022 },
  camFill: { ...DAY0.camFill, intensity: 0.1 },
  post: {
    ...DAY0.post,
    outline: { ...DAY0.post.outline, enabled: false },
    grade: { ...DAY0.post.grade, exposure: 1.02, contrast: 1.26, saturation: 1.12, lift: "#0e0a10", sharpen: 0.35 },
    vignette: { ...DAY0.post.vignette, amount: 0.3 },
  },
};

// dusk for the explanation; an old photograph for 1902 (both without the set ink, like the day)
const DUSK0 = moodOf("dusk");
const DUSK = { ...DUSK0, fog: { ...DUSK0.fog, density: 0.003 }, post: { ...DUSK0.post, outline: { ...DUSK0.post.outline, enabled: false }, grade: { ...DUSK0.post.grade, contrast: 1.22, lift: "#0e0a12" } } };
const GOLD = moodOf("golden");
const SEPIA = {
  ...GOLD,
  fog: { ...GOLD.fog, color: "#d8c8a8", density: 0.006 },
  post: {
    ...GOLD.post,
    outline: { ...GOLD.post.outline, enabled: false },
    grade: { ...GOLD.post.grade, exposure: 1.0, contrast: 1.16, saturation: 0.12, shadowTint: "#4a2c18", highlightTint: "#ffe2b0", gain: "#fff0d8", lift: "#1a120c", splitAmount: 0.4 },
    vignette: { ...GOLD.post.vignette, amount: 0.55, softness: 0.65, color: "#1a0e06" },
    grain: 0.45,
    bloom: { ...GOLD.post.bloom, strength: 0.35 },
  },
};
const moodFor = (shot: string) => (shot === "S15" || shot === "S16" ? DUSK : shot === "S17" ? SEPIA : DAY);

const LayerView: React.FC<{ layer: Layer; t: number }> = ({ layer, t }) => {
  const { shot, cam, blurPx, opacity } = layer;
  const focus = shot.id === "S04" && t > T_DUOI - 0.6 ? VI_HEAD_DESK : shot.id === "S16" && t > T_CHU ? [DESK[0] + 0.3, 1.0, DESK[2]] as V3 : FOCUS[shot.id];
  const m = moodFor(shot.id);
  return (
    <AbsoluteFill style={{ opacity, filter: blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : undefined }}>
      <View mood={m} cam={cam} t={t} focus={focus} blur={SHOT_BLUR[shot.id]} exposure={shot.id === "S15" || shot.id === "S16" ? 0.25 : 0.16}>
        <CityEnv intensity={shot.id === "S15" || shot.id === "S16" ? 0.3 : 0.55} />
        <World t={t} cam={cam} shot={shot.id} />
        <CastLight at={shot.id === "S03" ? VI_HEAD_BAL : focus} cam={cam.pos} mood={m} />
      </View>
    </AbsoluteFill>
  );
};

const CHUNKS = makeChunks(WORDS as unknown as Word[], CAPTIONS_UNTIL);

export const RatShort: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  const fonts = useFonts();
  const assets = useRealAssets();
  const ready = fonts && assets;
  const g = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: BG }} />;
  const { n, fp } = sub ? subFrame(g) : { n: g, fp: g };
  const t = fp / FPS;
  const layers = layersAt(t);
  return (
    <AbsoluteFill style={{ background: BG }}>
      {layers.map((l, i) => (
        <LayerView key={`${l.shot.id}-${i}`} layer={l} t={t} />
      ))}
      <Captions chunks={CHUNKS} t={n / FPS} until={CAPTIONS_UNTIL} />
    </AbsoluteFill>
  );
};
