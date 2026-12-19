// Props for the rest of "Thưởng đuôi chuột" (an original story): the tally board, the tail heap, the cash box and its
// moth, scissors, the rat farm, the HỦY stamp, the street banner and the old enamel sign. PBR where it shows.
import React from "react";
import * as THREE from "three";
import { boxG, coreMat, cylG, Label, torG } from "../inkbeat/core/kit";
import type { V3 } from "../inkbeat/types";
import { DESK, DESK_H, FACADE_Z } from "./Pho";
import { Model, P, pbr, plain, tiledBox } from "../real/real";

const hash = (i: number, k = 0) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// ------------------------------------------------------------------ the tally board (an easel beside the desk)
export const TALLY: V3 = [DESK[0] + 1.25, DESK[1], DESK[2] - 0.35];
/** `count` is the number shown; `flip` 0..1 squashes the number card while it changes */
export const TallyBoard: React.FC<{ count: string; flip?: number; caption?: string }> = ({ count, flip = 0, caption = "ĐUÔI ĐÃ THU" }) => (
  <group position={TALLY} rotation={[0, -0.25, 0]}>
    {[-0.42, 0.42].map((x) => (
      <P key={x} g={tiledBox(0.05, 1.75, 0.05, 0.5)} m={pbr("wood_table_001", {})} p={[x, 0.86, -0.06]} r={[-0.08, 0, 0]} />
    ))}
    <P g={tiledBox(0.04, 1.6, 0.04, 0.5)} m={pbr("wood_table_001", {})} p={[0, 0.78, -0.42]} r={[0.32, 0, 0]} />
    <P g={tiledBox(1.0, 0.82, 0.04, 0.6)} m={pbr("wood_table_001", { tint: "#9a7a5a" })} p={[0, 1.38, 0]} />
    <mesh geometry={boxG(0.9, 0.72, 0.01)} material={plain("#22382c", 0.9, 0, 0.2)} position={[0, 1.38, 0.024]} receiveShadow />
    <Label text={caption} p={[0, 1.63, 0.031]} w={0.86} h={0.14} fg="#f2efe6" bg="none" font={0.085} />
    <group position={[0, 1.33, 0.031]} scale={[1, Math.max(0.03, Math.abs(Math.cos(Math.PI * flip))), 1]}>
      <Label text={count} p={[0, 0, 0]} w={0.86} h={0.42} fg="#ffffff" bg="none" font={0.32} />
    </group>
    <M2 />
  </group>
);
// a chalk ledge with two chalk sticks
const M2: React.FC = () => (
  <group position={[0, 0.98, 0.05]}>
    <P g={boxG(0.92, 0.03, 0.06)} m={pbr("wood_table_001", {})} />
    <mesh geometry={cylG(0.008, 0.008, 0.07, 8)} material={plain("#f4f2ea", 0.9)} position={[0.2, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} />
    <mesh geometry={cylG(0.008, 0.008, 0.05, 8)} material={plain("#f0d8d0", 0.9)} position={[-0.15, 0.02, 0.01]} rotation={[0, 0, Math.PI / 2]} />
  </group>
);

// ------------------------------------------------------------------ tails: instanced (hundreds stay cheap)
const TAIL_GEO = (() => {
  const pts = [0, 1, 2, 3, 4, 5].map((k) => new THREE.Vector3(k * 0.05, 0.004 * Math.sin(k * 1.3), 0.012 * Math.sin(k * 0.9)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.006, 6, false);
})();
const TAIL_MAT = new THREE.MeshStandardMaterial({ color: "#c98f86", roughness: 0.55, envMapIntensity: 0.6 });
/** `n` tails piled in a cone (base radius r, height h) around `p`; `grow` 0..1 fills the pile from the bottom */
export const TailHeap: React.FC<{ p: V3; n: number; r: number; h: number; grow?: number; spill?: number }> = ({ p, n, r, h, grow = 1, spill = 0 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const shown = Math.max(0, Math.min(n, Math.round(n * grow)));
  React.useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const u = i / n; // lower first
      const y = h * (1 - Math.sqrt(1 - u)) ;
      const rr = (r + spill) * (1 - y / h) * Math.sqrt(hash(i, 1));
      const a = hash(i, 2) * Math.PI * 2;
      o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      o.rotation.set((hash(i, 3) - 0.5) * 1.2, hash(i, 4) * Math.PI * 2, (hash(i, 5) - 0.5) * 1.2);
      o.scale.setScalar(i < shown ? 1 : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, r, h, shown, spill]);
  return <instancedMesh ref={ref} args={[TAIL_GEO, TAIL_MAT, n]} position={p} castShadow receiveShadow />;
};
/** tails falling in an arc from `a` to the pile at `b` (a handful in flight) */
export const FallingTails: React.FC<{ a: V3; b: V3; t: number; t0: number; n: number; dur?: number }> = ({ a, b, t, t0, n, dur = 0.5 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const u = (t - t0 - i * 0.05) / dur;
      if (u < 0 || u > 1) return null;
      const p: V3 = [a[0] + (b[0] - a[0]) * u + 0.04 * Math.sin(i * 2.1), a[1] + (b[1] - a[1]) * u + 0.25 * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u + 0.04 * Math.cos(i * 1.7)];
      return <mesh key={i} geometry={TAIL_GEO} material={TAIL_MAT} position={p} rotation={[u * 6 + i, u * 4, i]} castShadow />;
    })}
  </>
);

// ------------------------------------------------------------------ the cash box and its moth
export const CASHBOX: V3 = [DESK[0] - 0.25, DESK[1] + DESK_H, DESK[2] + 0.05];
export const CashBox: React.FC<{ open: number }> = ({ open }) => (
  <group position={CASHBOX}>
    <P g={boxG(0.32, 0.1, 0.22)} m={plain("#b0372e", 0.35, 0.6, 1)} p={[0, 0.05, 0]} />
    <mesh geometry={boxG(0.3, 0.005, 0.2)} material={plain("#2a1e1a", 0.9)} position={[0, 0.098, 0]} />
    <group position={[0, 0.1, -0.11]} rotation={[-open * 1.9, 0, 0]}>
      <P g={boxG(0.33, 0.02, 0.23)} m={plain("#b0372e", 0.35, 0.6, 1)} p={[0, 0.01, 0.115]} />
      <mesh geometry={boxG(0.05, 0.012, 0.03)} material={plain("#d8c070", 0.3, 1)} position={[0, 0.025, 0.2]} />
    </group>
    {/* nothing inside but a paper clip and dust */}
    <mesh geometry={torG(0.012, 0.0025)} material={plain("#c8ccd4", 0.3, 1)} position={[0.05, 0.012, 0.03]} rotation={[Math.PI / 2, 0, 0.4]} />
  </group>
);
export const Moth: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const u = t - t0;
  if (u < 0 || u > 2.5) return null;
  const p: V3 = [CASHBOX[0] + 0.25 * Math.sin(u * 2.2) + 0.1 * u, CASHBOX[1] + 0.1 + 0.55 * u, CASHBOX[2] + 0.15 * Math.cos(u * 3) + 0.15 * u];
  const flap = Math.sin(u * 60) * 0.9;
  return (
    <group position={p} rotation={[0, u * 2, 0]}>
      <mesh geometry={new THREE.CapsuleGeometry(0.006, 0.02, 4, 8)} material={plain("#8a7a68", 0.9)} rotation={[0, 0, Math.PI / 2]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={boxG(0.03, 0.002, 0.026)} material={plain("#cbbfa8", 0.9)} position={[0, 0, s * 0.015]} rotation={[s * flap, 0, 0]} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ scissors (two blades that close on `snip` 0..1)
export const Scissors: React.FC<{ p: V3; r?: V3; snip: number }> = ({ p, r, snip }) => {
  const a = 0.45 * (1 - snip);
  const steel = plain("#d4d8de", 0.2, 1, 1.3);
  const handle = plain("#d23a3a", 0.4);
  return (
    <group position={p} rotation={r}>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, 0, s * a]}>
          <mesh geometry={boxG(0.11, 0.008, 0.004)} material={steel} position={[0.055, 0, s * 0.002]} />
          <mesh geometry={torG(0.018, 0.005)} material={handle} position={[-0.03, -s * 0.012, s * 0.002]} />
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the rat farm (behind the neighbor's house)
export const FARM: V3 = [16.2, 0.12, -4.2];
const CAGE_W = 0.62;
const CAGE_H = 0.42;
/** one farm cage (wire box on a slatted floor); `door` 0..1 swings its front open */
export const FarmCage: React.FC<{ p: V3; door?: number }> = ({ p, door = 0 }) => {
  const wire = plain("#a8aeb8", 0.35, 0.9, 1);
  return (
    <group position={p}>
      <P g={boxG(CAGE_W, 0.02, 0.42)} m={pbr("wood_table_001", {})} p={[0, 0.01, 0]} />
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`b${i}`} geometry={boxG(0.006, CAGE_H, 0.006)} material={wire} position={[-CAGE_W / 2 + (i * CAGE_W) / 8, CAGE_H / 2, -0.2]} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <group key={`s${i}`}>
          <mesh geometry={boxG(0.006, CAGE_H, 0.006)} material={wire} position={[-CAGE_W / 2, CAGE_H / 2, -0.2 + i * 0.08]} />
          <mesh geometry={boxG(0.006, CAGE_H, 0.006)} material={wire} position={[CAGE_W / 2, CAGE_H / 2, -0.2 + i * 0.08]} />
          <mesh geometry={boxG(CAGE_W, 0.006, 0.006)} material={wire} position={[0, CAGE_H, -0.2 + i * 0.08]} />
        </group>
      ))}
      {/* the front door, hinged at the top */}
      <group position={[0, CAGE_H, 0.21]} rotation={[-door * 1.6, 0, 0]}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={boxG(0.006, CAGE_H, 0.006)} material={wire} position={[-CAGE_W / 2 + (i * CAGE_W) / 8, -CAGE_H / 2, 0]} />
        ))}
        <mesh geometry={boxG(CAGE_W, 0.012, 0.012)} material={wire} position={[0, -CAGE_H, 0]} />
      </group>
    </group>
  );
};
/** cage slots of the farm: 4 wide x 3 high on wooden shelves, against a back wall */
export const FARM_SLOTS: V3[] = [];
for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) FARM_SLOTS.push([FARM[0] - 1.05 + col * 0.7, FARM[1] + 0.05 + row * 0.62, FARM[2] - 0.15]);
export const FarmSet: React.FC<{ door: number[] }> = ({ door }) => (
  <group>
    {/* the back wall and two side walls of corrugated iron (the yard), a concrete floor */}
    <P g={tiledBox(4.4, 3.2, 0.06, 1.2)} m={pbr("corrugated_iron", { tint: "#9aa2a8", metal: 0.4, repeat: [1, 1] })} p={[FARM[0], 1.6, FARM[2] - 0.6]} />
    {[-1, 1].map((s) => (
      <P key={s} g={tiledBox(0.06, 2.4, 3.2, 1.2)} m={pbr("corrugated_iron", { tint: "#8f979c", metal: 0.4 })} p={[FARM[0] + s * 2.2, 1.2, FARM[2] + 1.0]} />
    ))}
    <P g={tiledBox(4.4, 0.04, 3.4, 1.0)} m={pbr("concrete_wall_008", { tint: "#b8b2a8" })} p={[FARM[0], 0.1, FARM[2] + 1.0]} />
    {/* shelves */}
    {[0, 1, 2].map((row) => (
      <P key={row} g={tiledBox(3.0, 0.04, 0.5, 0.6)} m={pbr("wood_table_001", { tint: "#8a6a4a" })} p={[FARM[0], FARM[1] + 0.03 + row * 0.62, FARM[2] - 0.15]} />
    ))}
    {[-1.5, 1.5].map((x) => (
      <P key={x} g={tiledBox(0.06, 1.9, 0.06, 0.5)} m={pbr("wood_table_001", { tint: "#7a5a3a" })} p={[FARM[0] + x, FARM[1] + 0.95, FARM[2] - 0.15]} />
    ))}
    {FARM_SLOTS.map((p, i) => (
      <FarmCage key={i} p={p} door={door[i] ?? 0} />
    ))}
    {/* the hand-painted sign on a board */}
    <group position={[FARM[0], 2.25, FARM[2] - 0.5]} rotation={[0, 0, -0.04]}>
      <P g={tiledBox(1.7, 0.5, 0.03, 0.6)} m={pbr("wood_table_001", { tint: "#d8c8a8" })} />
      <Label text="TRẠI CHUỘT" p={[0, 0, 0.02]} w={1.6} h={0.42} fg="#b8241e" bg="none" font={0.3} />
    </group>
    {/* feed sacks and a bucket */}
    <Model name="trashbag" p={[FARM[0] + 1.75, FARM[1], FARM[2] + 0.4]} r={[0, 0.8, 0]} />
    <Model name="plastic_crate_01" p={[FARM[0] - 1.8, FARM[1], FARM[2] + 0.5]} s={1.3} />
  </group>
);

// ------------------------------------------------------------------ the HỦY stamp over the notice
export const HuyStamp: React.FC<{ p: V3; k: number }> = ({ p, k }) => {
  if (k <= 0) return null;
  const s = 1 + 0.6 * (1 - Math.min(1, k)) ** 2;
  return (
    <group position={p} rotation={[0, 0, 0.18]} scale={s}>
      <mesh geometry={boxG(0.9, 0.36, 0.002)} material={coreMat("#c81e1e", 1, 0.15)} />
      {[-1, 1].map((y) => (
        <mesh key={y} geometry={boxG(0.92, 0.035, 0.003)} material={coreMat("#c81e1e", 1, 0.95)} position={[0, y * 0.18, 0.001]} />
      ))}
      {[-1, 1].map((x) => (
        <mesh key={x} geometry={boxG(0.035, 0.36, 0.003)} material={coreMat("#c81e1e", 1, 0.95)} position={[x * 0.46, 0, 0.001]} />
      ))}
      <Label text="HỦY" p={[0, 0, 0.003]} w={0.8} h={0.32} fg="#c81e1e" bg="none" font={0.28} />
    </group>
  );
};

// ------------------------------------------------------------------ the street banner (unrolls downward)
export const BANNER: V3 = [2.4, 5.3, 0.1];
export const Banner: React.FC<{ unroll: number }> = ({ unroll }) => {
  const u = Math.max(0, Math.min(1, unroll));
  const H = 1.1;
  return (
    <group position={BANNER} rotation={[0, Math.PI / 2, 0]}>
      {/* the rope across the street, facade to facade */}
      <mesh geometry={cylG(0.012, 0.012, 10.4, 6)} material={plain("#2a2a2a", 0.8)} rotation={[0, 0, Math.PI / 2]} position={[0, 0.02, 0]} />
      <mesh geometry={cylG(0.06, 0.06, 6.4, 16)} material={plain("#a8241c", 0.7)} rotation={[0, 0, Math.PI / 2]} position={[0, -H * u, 0]} />
      <group position={[0, -(H * u) / 2, 0]} scale={[1, Math.max(0.001, u), 1]}>
        <mesh geometry={boxG(6.4, H, 0.01)} material={plain("#c8241c", 0.8, 0, 0.4)} castShadow />
        <Label text="HIỆU ỨNG RẮN HỔ MANG" p={[0, 0, 0.007]} w={6.2} h={0.8} fg="#ffd84a" bg="none" font={0.56} />
        <Label text="HIỆU ỨNG RẮN HỔ MANG" p={[0, 0, -0.007]} r={[0, Math.PI, 0]} w={6.2} h={0.8} fg="#ffd84a" bg="none" font={0.56} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the old enamel street sign (the 1902 ending)
export const OLD_SIGN: V3 = [0, 2.85, FACADE_Z + 0.14]; // where the PHỞ GÀ board hangs today (hidden in 1902)
export const OldSign: React.FC = () => (
  <group position={OLD_SIGN}>
    <mesh geometry={boxG(1.9, 0.7, 0.03)} material={plain("#1f3a6a", 0.35, 0.2, 0.8)} castShadow />
    <mesh geometry={boxG(1.82, 0.62, 0.004)} material={plain("#f2ecdc", 0.5)} position={[0, 0, 0.017]} />
    <mesh geometry={boxG(1.74, 0.54, 0.004)} material={plain("#1f3a6a", 0.35, 0.2, 0.8)} position={[0, 0, 0.02]} />
    <Label text="HÀ NỘI 1902" p={[0, 0, 0.024]} w={1.66} h={0.44} fg="#f2ecdc" bg="none" font={0.3} />
  </group>
);

/** a plastic bag of tails a neighbor carries (the CC0 trash-bag model, small, tinted by the bag color via a ring) */
export const TailBag: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={[p[0], p[1] - 0.16, p[2]]}>
    <Model name="trashbag" p={[0, 0, 0]} fit={0.3} />
    <mesh geometry={torG(0.035, 0.007)} material={plain(c, 0.4)} position={[0, 0.3, 0]} />
  </group>
);
