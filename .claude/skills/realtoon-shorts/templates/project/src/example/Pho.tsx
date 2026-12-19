// "Thưởng đuôi chuột": an original Hà Nội street set (generic tube houses, invented shop names, no real brands),
// plus its props and the rats. Real scale in meters; the street runs along x; the far facades stand at z = -5 facing
// +z, the near ones at z = +5.2 facing -z. Everything is a pure function of its props (no clocks, no randomness).
import React from "react";
import * as THREE from "three";
import { boxG, coneG, coreMat, cylG, Label, M, sphG, torG } from "../inkbeat/core/kit";
import type { V3 } from "../inkbeat/types";

const D2R = Math.PI / 180;
const hash = (i: number, k = 0) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// ------------------------------------------------------------------ layout
export const FACADE_Z = -5;
export const CURB_Z = -3;
export const FLOOR_H = 3.2;
export const VI_HOUSE_X = 0;
/** Vi's balcony floor (first floor up), and where she stands on it */
export const BALCONY_Y = FLOOR_H + 0.12;
export const VI_BALCONY: V3 = [VI_HOUSE_X + 0.2, BALCONY_Y, FACADE_Z + 0.55];
export const MANHOLE: V3 = [1.6, 0, 0.2];
export const DESK: V3 = [-6.2, 0.12, -3.9]; // the ward's folding desk on the far sidewalk (its center, floor level)
export const DESK_H = 0.74;
export const NOTICE: V3 = [-7.45, 1.55, FACADE_Z + 0.04]; // the bounty board on the wall beside the desk
export const POLE: V3 = [-3.4, 0, -3.25];
export const WIRE_Y = 5.6; // the main wire bundle height along the far curb
export const WIRE_Z = -3.6;

// ------------------------------------------------------------------ tube houses
type HouseSpec = { x: number; w: number; floors: number; wall: string; shutter: string; sign?: string; signBg?: string; awning?: string };
const FAR: HouseSpec[] = [
  { x: -12.2, w: 4.2, floors: 4, wall: "#e9c35b", shutter: "#3f7a5a", sign: "SỬA XE", signBg: "#2f5fa8", awning: "#2f5fa8" },
  { x: -8.2, w: 3.8, floors: 3, wall: "#efe2c4", shutter: "#3d6f8f", sign: "PHƯỜNG HOA SỮA", signBg: "#b8342a" },
  { x: -4.3, w: 4.0, floors: 4, wall: "#9cc9bd", shutter: "#3f7a5a", sign: "TẠP HÓA CÔ BA", signBg: "#d9a13a", awning: "#c83a3a" },
  { x: 0.0, w: 4.4, floors: 4, wall: "#e9a99b", shutter: "#3f7a5a", sign: "PHỞ GÀ", signBg: "#2a7a4a", awning: "#e8b830" },
  { x: 4.4, w: 3.6, floors: 5, wall: "#f0d78a", shutter: "#356b84", sign: "CƠM BÌNH DÂN", signBg: "#c83a3a", awning: "#3d8a86" },
  { x: 8.4, w: 4.2, floors: 3, wall: "#b9d2e6", shutter: "#3f7a5a", sign: "KHÓA - CHÌA", signBg: "#3a3a46" },
  { x: 12.4, w: 3.8, floors: 4, wall: "#e6cf9e", shutter: "#3f7a5a", sign: "TRÀ ĐÁ", signBg: "#2a7a4a", awning: "#c83a3a" },
];
const NEAR: HouseSpec[] = [
  { x: -10.0, w: 4.0, floors: 3, wall: "#efe2c4", shutter: "#3d6f8f" },
  { x: -6.0, w: 4.0, floors: 4, wall: "#e9c35b", shutter: "#3f7a5a", sign: "BÁNH CUỐN", signBg: "#c83a3a" },
  { x: -2.0, w: 4.0, floors: 3, wall: "#b9d2e6", shutter: "#356b84" },
  { x: 2.0, w: 4.0, floors: 4, wall: "#e9a99b", shutter: "#3f7a5a", sign: "MAY ĐO", signBg: "#3a3a46" },
  { x: 6.0, w: 4.0, floors: 3, wall: "#9cc9bd", shutter: "#3f7a5a" },
  { x: 10.0, w: 4.0, floors: 4, wall: "#f0d78a", shutter: "#3d6f8f" },
];

/** green louvered double shutters (the Hà Nội look), half open */
const Shutters: React.FC<{ p: V3; w: number; h: number; c: string; open?: number }> = ({ p, w, h, c, open = 0.5 }) => (
  <group position={p}>
    <mesh geometry={boxG(w, h, 0.02)} material={coreMat("#22283a", 0.8)} />
    {[-1, 1].map((s) => (
      <group key={s} position={[s * (w / 2), 0, 0.02]} rotation={[0, -s * open * 1.3, 0]}>
        <M g={boxG(w / 2, h, 0.04)} c={c} tex="wood" p={[-s * (w / 4), 0, 0.02]} />
        {Array.from({ length: 7 }, (_, i) => (
          <M key={i} g={boxG(w / 2 - 0.08, 0.025, 0.03)} c="#2a4a3a" p={[-s * (w / 4), -h / 2 + 0.18 + i * ((h - 0.3) / 6), 0.045]} />
        ))}
      </group>
    ))}
  </group>
);

/** a balcony slab with a railing of thin bars and a couple of potted plants */
const Balcony: React.FC<{ p: V3; w: number; plants?: number }> = ({ p, w, plants = 2 }) => (
  <group position={p}>
    <M g={boxG(w, 0.14, 1.0)} c="#d8d2c4" tex="plaster" p={[0, 0, 0.5]} />
    <M g={boxG(w, 0.05, 0.05)} c="#2e3440" tex="metal" p={[0, 1.02, 0.98]} />
    {Array.from({ length: Math.round(w / 0.16) }, (_, i) => (
      <M key={i} g={boxG(0.022, 0.95, 0.022)} c="#2e3440" p={[-w / 2 + 0.08 + i * 0.16, 0.54, 0.98]} />
    ))}
    {[-1, 1].map((s) => (
      <M key={s} g={boxG(0.05, 1.0, 1.0)} c="#2e3440" tex="metal" p={[s * (w / 2 - 0.025), 0.55, 0.5]} />
    ))}
    {Array.from({ length: plants }, (_, i) => (
      <group key={i} position={[-w / 2 + 0.45 + i * 0.7, 0.07, 0.8]}>
        <M g={cylG(0.13, 0.1, 0.22, 14)} c="#b8562e" p={[0, 0.11, 0]} />
        <M g={sphG(0.2, 12)} c="#3f8a3a" p={[0, 0.36, 0]} s={[1, 0.85, 1]} />
      </group>
    ))}
  </group>
);

const TubeHouse: React.FC<{ h: HouseSpec; facing: 1 | -1; z: number; i: number }> = ({ h, facing, z, i }) => {
  const H = h.floors * FLOOR_H;
  return (
    <group position={[h.x, 0, z]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
      {/* the body goes deep behind the facade; facades never share a face with the neighbors (1 cm gaps) */}
      <M g={boxG(h.w - 0.02, H, 8)} c={h.wall} tex="plaster" p={[0, H / 2, -4]} />
      <M g={boxG(h.w + 0.04, 0.22, 0.3)} c="#e8e0d0" p={[0, H + 0.05, 0.05]} />
      <M g={cylG(0.42, 0.42, 1.1, 18)} c="#c9ced6" tex="metal" p={[h.w * 0.22, H + 0.7, -1.2]} />
      {/* ground floor: a shop opening with a roll-up shutter half up, a sign board above */}
      <mesh geometry={boxG(h.w - 0.6, 2.5, 0.02)} material={coreMat("#2a2430", 0.7)} position={[0, 1.25, 0.012]} />
      <group position={[0, 2.25, 0.04]}>
        {Array.from({ length: 6 }, (_, k) => (
          <M key={k} g={boxG(h.w - 0.6, 0.08, 0.04)} c="#9aa0aa" tex="metal" p={[0, -k * 0.09, 0]} />
        ))}
      </group>
      {h.sign ? (
        <group position={[0, 2.85, 0.1]}>
          <M g={boxG(h.w - 0.4, 0.62, 0.06)} c={h.signBg ?? "#c83a3a"} />
          <Label text={h.sign} p={[0, 0, 0.035]} w={h.w - 0.6} h={0.5} fg="#fff6e0" bg="none" font={0.34} />
        </group>
      ) : null}
      {h.awning ? <M g={boxG(h.w - 0.3, 0.05, 1.3)} c={h.awning} tex="fabric" p={[0, 2.5, 0.65]} r={[0.28, 0, 0]} /> : null}
      {/* upper floors: shutters + a balcony on every other floor, an AC unit here and there */}
      {Array.from({ length: h.floors - 1 }, (_, f) => {
        const y = FLOOR_H * (f + 1);
        const balcony = (f + i) % 2 === 0 || (h.x === VI_HOUSE_X && f === 0);
        return (
          <group key={f}>
            <Shutters p={[0, y + 1.25, 0.015]} w={Math.min(1.9, h.w - 1.2)} h={2.1} c={h.shutter} open={0.25 + 0.5 * hash(i, f)} />
            {balcony ? <Balcony p={[0, y + 0.05, 0]} w={h.w - 0.3} plants={1 + Math.floor(hash(i, f + 3) * 3)} /> : <M g={boxG(h.w - 0.6, 0.1, 0.25)} c="#d8d2c4" p={[0, y + 0.1, 0.12]} />}
            {hash(i, f + 7) > 0.55 ? <M g={boxG(0.8, 0.55, 0.28)} c="#e8e8e4" tex="metal" p={[h.w / 2 - 0.65, y + 2.65, 0.16]} /> : null}
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ the street, poles, wires, dressing
const wireGeo = (a: V3, b: V3, sag: number, r: number) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5, false);
};
/** the wire bundle (8 wires, slightly different sags) along the far curb, pole to pole */
const WIRES = (() => {
  const g: THREE.BufferGeometry[] = [];
  for (let span = -2; span < 2; span++) {
    const x0 = POLE[0] + span * 9;
    for (let k = 0; k < 8; k++) {
      const dy = (k % 4) * 0.09 - 0.12;
      const dz = Math.floor(k / 4) * 0.12 - 0.06;
      g.push(wireGeo([x0, WIRE_Y + 0.4 + dy, WIRE_Z + dz], [x0 + 9, WIRE_Y + 0.4 + dy, WIRE_Z + dz], 0.35 + 0.06 * k, 0.012 + 0.004 * (k % 3)));
    }
  }
  // a few drops from the bundle to the houses
  for (let k = 0; k < 6; k++) {
    const x = FAR[k].x + 0.8;
    g.push(wireGeo([x - 1.2, WIRE_Y + 0.2, WIRE_Z], [x, FLOOR_H * 2 + 0.4, FACADE_Z + 0.05], 0.25, 0.01));
  }
  return g;
})();
/** the wire the S03 rat runs along: [x, y, z] at parameter x (the lowest wire of the bundle, front row) */
export const wireAt = (x: number): V3 => {
  const span = Math.floor((x - POLE[0]) / 9);
  const x0 = POLE[0] + span * 9;
  const u = (x - x0) / 9;
  return [x, WIRE_Y + 0.4 - 0.12 - 0.35 * 4 * u * (1 - u) + 0.03, WIRE_Z - 0.06];
};

const Pole: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g={cylG(0.11, 0.15, 7.6, 12)} c="#a9a49a" tex="stone" p={[0, 3.8, 0]} />
    <M g={boxG(1.2, 0.08, 0.08)} c="#6a6a6a" tex="metal" p={[0, 6.9, 0]} />
    {/* the famous tangle: coils of slack cable hanging at the pole */}
    {Array.from({ length: 5 }, (_, i) => (
      <M key={i} g={torG(0.28 + 0.05 * i, 0.016)} c="#1e1e24" p={[0.05 * i - 0.1, WIRE_Y - 0.1 - 0.12 * i, -0.15]} r={[0.3 * i, 0.5 + 0.4 * i, 0.2]} />
    ))}
  </group>
);

/** the ward loudspeaker: two horn speakers on the pole */
export const Loudspeaker: React.FC<{ p: V3; kick?: number }> = ({ p, kick = 0 }) => (
  <group position={p}>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.32, 0, 0.1]} rotation={[0.25, s * 0.5, 0]} scale={1 + 0.08 * kick}>
        <M g={coneG(0.24, 0.5, 18)} c="#c9ccd2" tex="metal" r={[-Math.PI / 2, 0, 0]} p={[0, 0, 0.2]} />
        <M g={cylG(0.08, 0.08, 0.2, 12)} c="#8a8e96" r={[Math.PI / 2, 0, 0]} p={[0, 0, -0.1]} />
      </group>
    ))}
    <M g={boxG(0.9, 0.06, 0.06)} c="#6a6a6a" tex="metal" />
  </group>
);

/** a parked motorbike (scooter shape; generic, no brand), facing +x, wheels on y 0 */
export const Moto: React.FC<{ p: V3; yaw?: number; c: string }> = ({ p, yaw = 0, c }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[-0.62, 0.62].map((x) => (
      <group key={x} position={[x, 0.27, 0]}>
        <M g={torG(0.22, 0.07)} c="#1d1d22" />
        <M g={cylG(0.1, 0.1, 0.12, 12)} c="#a8acb4" tex="metal" r={[Math.PI / 2, 0, 0]} />
      </group>
    ))}
    <M g={boxG(1.0, 0.3, 0.32)} c={c} p={[-0.15, 0.55, 0]} />
    <M g={boxG(0.7, 0.12, 0.3)} c="#22222a" p={[-0.25, 0.76, 0]} />
    <M g={boxG(0.18, 0.75, 0.34)} c={c} p={[0.5, 0.65, 0]} r={[0, 0, -0.25]} />
    <M g={cylG(0.025, 0.025, 0.62, 8)} c="#2a2a30" p={[0.62, 1.05, 0]} r={[Math.PI / 2, 0, 0]} />
    <M g={sphG(0.07, 10)} c="#fff4c8" p={[0.66, 0.92, 0]} />
  </group>
);

/** a low plastic stool (the sidewalk kind) */
export const Stool: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <M g={boxG(0.3, 0.035, 0.3)} c={c} p={[0, 0.27, 0]} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <M key={`${sx}${sz}`} g={boxG(0.035, 0.27, 0.035)} c={c} p={[sx * 0.12, 0.135, sz * 0.12]} r={[sz * 0.1, 0, -sx * 0.1]} />))}
  </group>
);

/** a bánh mì cart: a glass case on a small cart */
export const BanhMiCart: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <M g={boxG(1.1, 0.06, 0.6)} c="#8a5a32" tex="wood" p={[0, 0.8, 0]} />
    <M g={boxG(1.1, 0.7, 0.04)} c="#c83a3a" p={[0, 0.45, 0.28]} />
    <mesh geometry={boxG(1.0, 0.55, 0.5)} material={coreMat("#dff4ff", 1, 0.25)} position={[0, 1.12, 0]} />
    <M g={boxG(1.04, 0.04, 0.54)} c="#c9ccd2" tex="metal" p={[0, 1.4, 0]} />
    {Array.from({ length: 6 }, (_, i) => (
      <M key={i} g={cylG(0.045, 0.04, 0.32, 10)} c="#e0a24a" p={[-0.35 + (i % 3) * 0.35, 0.92 + Math.floor(i / 3) * 0.1, -0.1 + Math.floor(i / 3) * 0.12]} r={[0, 0, Math.PI / 2]} />
    ))}
    {[-0.4, 0.4].map((x) => (
      <M key={x} g={torG(0.14, 0.04)} c="#1d1d22" p={[x, 0.14, 0.3]} />
    ))}
    <group position={[0, 0.45, 0.31]}>
      <Label text="BÁNH MÌ" p={[0, 0, 0]} w={0.95} h={0.4} fg="#fff6e0" bg="none" font={0.3} />
    </group>
  </group>
);

export const Street: React.FC = () => (
  <group>
    {/* asphalt, curbs, tiled sidewalks (red-and-grey hexagon feel from the tile texture) */}
    <M g={boxG(60, 0.04, 6)} c="#55555e" tex="stone" ts={0.5} p={[0, -0.02, 0]} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <M g={boxG(60, 0.16, 0.18)} c="#bdb7aa" tex="stone" p={[0, 0.06, s * 3.03]} />
        <M g={boxG(60, 0.12, 2.1)} c="#b8857a" tex="stone" ts={1.6} p={[0, 0.06, s * 4.15]} />
      </group>
    ))}
    {Array.from({ length: 12 }, (_, i) => (
      <M key={i} g={boxG(1.6, 0.005, 0.12)} c="#efe9da" p={[-22 + i * 4, 0.003, 0]} />
    ))}
    {FAR.map((h, i) => (
      <TubeHouse key={`f${i}`} h={h} facing={1} z={FACADE_Z} i={i} />
    ))}
    {NEAR.map((h, i) => (
      <TubeHouse key={`n${i}`} h={h} facing={-1} z={5.2} i={i + 3} />
    ))}
    {[-1, 0, 1].map((k) => (
      <Pole key={k} p={[POLE[0] + k * 9, 0, POLE[2]]} />
    ))}
    {WIRES.map((g, i) => (
      <M key={i} g={g} c="#1e1e24" cast={false} />
    ))}
    <Loudspeaker p={[POLE[0], 6.5, POLE[2]]} />
    {/* the manhole rim (the cover itself is animated by the Short) */}
    <M g={cylG(0.42, 0.42, 0.03, 24)} c="#3a3a40" tex="metal" p={[MANHOLE[0], 0.0, MANHOLE[2]]} />
    <mesh geometry={cylG(0.36, 0.36, 0.032, 24)} material={coreMat("#0c0a10", 1)} position={[MANHOLE[0], 0.002, MANHOLE[2]]} />
    {/* dressing: bikes on both sidewalks, stools, a bánh mì cart, a tree */}
    <Moto p={[-1.6, 0.12, -4.2]} yaw={0.35} c="#c83a3a" />
    <Moto p={[2.6, 0.12, -4.3]} yaw={-0.3} c="#2f5fa8" />
    <Moto p={[5.2, 0.12, -4.1]} yaw={0.2} c="#e8e4dc" />
    <Moto p={[-3.5, 0.12, 4.3]} yaw={2.9} c="#3d8a86" />
    <Moto p={[3.8, 0.12, 4.2]} yaw={3.3} c="#d9a13a" />
    <Stool p={[-4.6, 0.12, -3.7]} c="#2f6fd0" />
    <Stool p={[-4.1, 0.12, -3.45]} c="#d23a3a" />
    <Stool p={[7.2, 0.12, -3.8]} c="#d23a3a" />
    <BanhMiCart p={[6.4, 0.12, -3.55]} yaw={0.1} />
    <group position={[10.4, 0.12, -3.5]}>
      <M g={cylG(0.18, 0.24, 4.2, 10)} c="#6b4b3b" tex="wood" p={[0, 2.1, 0]} />
      <M g={sphG(1.6, 14)} c="#4f8f3a" p={[0, 4.6, 0]} s={[1.2, 0.8, 1.1]} />
    </group>
  </group>
);

// ------------------------------------------------------------------ the ward desk, cash, the notice
/** a generic banknote stack (no real banknote art: a plain green note with "5.000") */
export const CashStack: React.FC<{ p: V3; yaw?: number; n?: number }> = ({ p, yaw = 0, n = 10 }) => {
  const top = 0.0045 * n;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh geometry={boxG(0.16, top, 0.075)} position={[0, top / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#7fae96" roughness={0.85} />
      </mesh>
      {/* a paper band around the bundle */}
      <mesh geometry={boxG(0.025, top + 0.002, 0.077)} position={[-0.045, top / 2, 0]} castShadow>
        <meshStandardMaterial color="#f2e8d2" roughness={0.9} />
      </mesh>
      {/* the top notes fanned out, each with a big printed value (a generic note, no real banknote art) */}
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0.01 * k, top + 0.002 + 0.002 * k, 0.006 * k]} rotation={[0, 0.22 * k - 0.2, 0]}>
          <mesh geometry={boxG(0.16, 0.0015, 0.075)} castShadow receiveShadow>
            <meshStandardMaterial color={k === 2 ? "#a6d4bd" : "#93c3ac"} roughness={0.8} />
          </mesh>
          <mesh geometry={boxG(0.15, 0.0016, 0.012)} position={[0, 0, -0.026]}>
            <meshStandardMaterial color="#4f8a70" roughness={0.8} />
          </mesh>
          <Label text="5.000" p={[0.02, 0.0012, 0.006]} r={[-Math.PI / 2, 0, 0]} w={0.1} h={0.045} fg="#163428" bg="none" font={0.036} />
        </group>
      ))}
    </group>
  );
};
export const Note: React.FC<{ p: V3; r: V3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    <M g={boxG(0.15, 0.002, 0.07)} c="#9ccbb4" tex="paper" />
  </group>
);

export const Desk: React.FC = () => (
  <group position={DESK}>
    <M g={boxG(1.3, 0.04, 0.66)} c="#c8945a" tex="planks" p={[0, DESK_H - 0.02, 0]} />
    {[-1, 1].map((s) => (
      <M key={s} g={boxG(0.04, DESK_H - 0.04, 0.6)} c="#3a3a40" tex="metal" p={[s * 0.6, (DESK_H - 0.04) / 2, 0]} />
    ))}
    {/* a tin tray for the tails and a little rubber stamp */}
    <M g={boxG(0.34, 0.03, 0.24)} c="#c9ccd2" tex="metal" p={[0.38, DESK_H + 0.015, 0.06]} />
    <M g={cylG(0.03, 0.03, 0.07, 10)} c="#c83a3a" p={[-0.45, DESK_H + 0.035, -0.18]} />
  </group>
);

/** the ward's bounty notice board on the wall (the notice can be slapped up: `stick` 0..1) */
export const NoticeBoard: React.FC<{ stick: number }> = ({ stick }) => {
  const s = stick <= 0 ? 0 : 1 + 0.35 * (1 - Math.min(1, stick)) ** 2;
  return (
    <group position={NOTICE}>
      <M g={boxG(1.5, 1.05, 0.06)} c="#2a5a3a" tex="wood" p={[0, 0, 0.03]} />
      <M g={boxG(1.6, 0.08, 0.1)} c="#8a5a32" tex="wood" p={[0, 0.56, 0.05]} />
      {stick > 0 ? (
        <group position={[0, -0.02, 0.07]} scale={s} rotation={[0, 0, 0.06 * (1 - Math.min(1, stick))]}>
          <M g={boxG(1.24, 0.82, 0.01)} c="#fbf6ea" tex="paper" />
          <Label text="THƯỞNG" p={[0, 0.2, 0.008]} w={1.15} h={0.34} fg="#c0281e" bg="none" font={0.3} />
          <Label text="5.000Đ / 1 ĐUÔI CHUỘT" p={[0, -0.17, 0.008]} w={1.2} h={0.3} fg="#1a1416" bg="none" font={0.155} />
        </group>
      ) : null}
    </group>
  );
};

/** a wire cage trap (open bottom), its bottom at `p` */
export const Cage: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 7 }, (_, i) => (
      <group key={i}>
        <M g={boxG(0.006, 0.16, 0.006)} c="#b8bcc4" e="#000000" p={[-0.12 + i * 0.04, 0.08, 0.08]} cast={false} />
        <M g={boxG(0.006, 0.16, 0.006)} c="#b8bcc4" e="#000000" p={[-0.12 + i * 0.04, 0.08, -0.08]} cast={false} />
      </group>
    ))}
    {Array.from({ length: 5 }, (_, i) => (
      <group key={i}>
        <M g={boxG(0.006, 0.16, 0.006)} c="#b8bcc4" e="#000000" p={[0.12, 0.08, -0.08 + i * 0.04]} cast={false} />
        <M g={boxG(0.006, 0.16, 0.006)} c="#b8bcc4" e="#000000" p={[-0.12, 0.08, -0.08 + i * 0.04]} cast={false} />
        <M g={boxG(0.24, 0.006, 0.006)} c="#b8bcc4" e="#000000" p={[0, 0.16, -0.08 + i * 0.04]} cast={false} />
      </group>
    ))}
    <M g={torG(0.04, 0.006)} c="#b8bcc4" e="#000000" p={[0, 0.2, 0]} />
  </group>
);

// ------------------------------------------------------------------ the rat (about 22 cm + tail), facing +x
const RAT_C = "#6e6258";
export type RatState = { p: V3; yaw: number; phase: number; s?: number; tail?: boolean; scared?: number };
export const Rat: React.FC<RatState> = ({ p, yaw, phase, s = 1, tail = true, scared = 0 }) => {
  const step = Math.sin(phase);
  const hop = Math.abs(Math.sin(phase)) * 0.018;
  return (
    <group position={[p[0], p[1] + hop * s, p[2]]} rotation={[0, yaw, 0]} scale={s}>
      <M g={sphG(0.06, 14)} c={RAT_C} p={[0, 0.06, 0]} s={[1.7, 0.95, 1.05]} />
      <M g={sphG(0.045, 10)} c="#a8968a" p={[0.01, 0.035, 0]} s={[1.6, 0.6, 0.9]} />
      <group position={[0.1, 0.075, 0]} rotation={[0, 0, -0.15 + 0.05 * step]}>
        <M g={coneG(0.045, 0.11, 12)} c={RAT_C} r={[0, 0, -Math.PI / 2]} p={[0.04, 0, 0]} />
        <M g={sphG(0.014, 8)} c="#e58a8a" p={[0.1, -0.003, 0]} />
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <M g={cylG(0.026, 0.026, 0.006, 12)} c="#d89a94" p={[-0.005, 0.042, sd * 0.03]} r={[Math.PI / 2 + sd * 0.3, 0, 0]} s={1 + 0.3 * scared} />
            <M g={sphG(0.011 * (1 + 0.5 * scared), 8)} c="#0e0a0c" p={[0.035, 0.02, sd * 0.028]} />
          </group>
        ))}
      </group>
      {[0, 1, 2, 3].map((k) => {
        const front = k < 2;
        const sd = k % 2 ? 1 : -1;
        const sw = Math.sin(phase + (front ? 0 : Math.PI) + (sd > 0 ? Math.PI : 0)) * 0.6;
        return <M key={k} g={cylG(0.01, 0.008, 0.05, 6)} c="#d89a94" p={[front ? 0.055 : -0.055, 0.02, sd * 0.035]} r={[0, 0, sw]} />;
      })}
      {tail
        ? [0, 1, 2, 3, 4].map((k) => {
            const w = Math.sin(phase * 0.5 - k * 0.8) * 0.25 * (k + 1);
            return <M key={k} g={cylG(0.009 - k * 0.0013, 0.009 - (k + 1) * 0.0013, 0.06, 6)} c="#d89a94" p={[-0.1 - k * 0.055, 0.045 - k * 0.006, 0.04 * Math.sin(phase * 0.5 - k * 0.8) * k * 0.4]} r={[0, w * 0.3, Math.PI / 2 + 0.12]} />;
          })
        : null}
    </group>
  );
};
/** a cut-off rat tail lying on something */
export const Tail: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[0, 1, 2, 3].map((k) => (
      <M key={k} g={cylG(0.008 - k * 0.0015, 0.008 - (k + 1) * 0.0015, 0.06, 6)} c="#d89a94" p={[k * 0.055, 0.008, 0.012 * Math.sin(k * 1.4)]} r={[0, 0.2 * Math.sin(k), Math.PI / 2]} />
    ))}
  </group>
);

export const deg = D2R;
