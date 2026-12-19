// The Hà Nội street of "Thưởng đuôi chuột", re-dressed with PBR materials and CC0 Poly Haven props (real.tsx).
// Same layout as Pho.tsx (the plan and the lenses stay valid); invented shop names, no real brands.
import React from "react";
import * as THREE from "three";
import { coreMat, cylG, Label, sphG, torG } from "../inkbeat/core/kit";
import type { V3 } from "../inkbeat/types";
import { DESK, DESK_H, FACADE_Z, FLOOR_H, MANHOLE, NOTICE, POLE, VI_HOUSE_X, WIRE_Y, WIRE_Z } from "./Pho";
import type { RatState } from "./Pho";
import { Model, P, pbr, plain, tiledBox } from "../real/real";

const hash = (i: number, k = 0) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const box = (w: number, h: number, d: number) => tiledBox(w, h, d, 1);

type HouseSpec = { x: number; w: number; floors: number; wall: string; shutter: string; sign?: string; signBg?: string; awning?: string };
const FAR: HouseSpec[] = [
  { x: -12.2, w: 4.2, floors: 4, wall: "#e8c46a", shutter: "#4f8a68", sign: "SỬA XE", signBg: "#2f5fa8", awning: "#2f5fa8" },
  { x: -8.2, w: 3.8, floors: 3, wall: "#efe4cc", shutter: "#4a7d9a", sign: "PHƯỜNG HOA SỮA", signBg: "#b8342a" },
  { x: -4.3, w: 4.0, floors: 4, wall: "#a9d1c4", shutter: "#4f8a68", sign: "TẠP HÓA CÔ BA", signBg: "#d9a13a", awning: "#c83a3a" },
  { x: 0.0, w: 4.4, floors: 4, wall: "#eab2a4", shutter: "#4f8a68", sign: "PHỞ GÀ", signBg: "#2a7a4a", awning: "#e8b830" },
  { x: 4.4, w: 3.6, floors: 5, wall: "#f0d78a", shutter: "#447a92", sign: "CƠM BÌNH DÂN", signBg: "#c83a3a", awning: "#3d8a86" },
  { x: 8.4, w: 4.2, floors: 3, wall: "#bcd4e6", shutter: "#4f8a68", sign: "KHÓA - CHÌA", signBg: "#3a3a46" },
  { x: 12.4, w: 3.8, floors: 4, wall: "#e6cf9e", shutter: "#4f8a68", sign: "TRÀ ĐÁ", signBg: "#2a7a4a", awning: "#c83a3a" },
];
const NEAR: HouseSpec[] = [
  { x: -10.0, w: 4.0, floors: 3, wall: "#efe4cc", shutter: "#4a7d9a" },
  { x: -6.0, w: 4.0, floors: 4, wall: "#e8c46a", shutter: "#4f8a68", sign: "BÁNH CUỐN", signBg: "#c83a3a" },
  { x: -2.0, w: 4.0, floors: 3, wall: "#bcd4e6", shutter: "#447a92" },
  { x: 2.0, w: 4.0, floors: 4, wall: "#eab2a4", shutter: "#4f8a68", sign: "MAY ĐO", signBg: "#3a3a46" },
  { x: 6.0, w: 4.0, floors: 3, wall: "#a9d1c4", shutter: "#4f8a68" },
  { x: 10.0, w: 4.0, floors: 4, wall: "#f0d78a", shutter: "#4a7d9a" },
];

const wallMat = (c: string) => pbr("painted_plaster_wall", { tint: c, repeat: [0.4, 0.4], normal: 1.2, env: 0.35 });
const IRON = () => plain("#2b2f38", 0.45, 0.6, 0.8);
const CONCRETE = () => pbr("concrete_wall_008", { repeat: [0.6, 0.6], tint: "#d8d2c6", env: 0.4 });

/** louvered double shutters, half open (paint over wood) */
const Shutters: React.FC<{ p: V3; w: number; h: number; c: string; open: number }> = ({ p, w, h, c, open }) => (
  <group position={p}>
    <mesh geometry={box(w, h, 0.02)} material={plain("#1c1f2a", 0.9)} />
    {[-1, 1].map((s) => (
      <group key={s} position={[s * (w / 2), 0, 0.02]} rotation={[0, -s * open * 1.3, 0]}>
        <P g={box(w / 2, h, 0.04)} m={plain(c, 0.55, 0, 0.5)} p={[-s * (w / 4), 0, 0.02]} />
        {Array.from({ length: 9 }, (_, i) => (
          <P key={i} g={box(w / 2 - 0.1, 0.03, 0.035)} m={plain(c, 0.45, 0, 0.5)} p={[-s * (w / 4), -h / 2 + 0.16 + i * ((h - 0.3) / 8), 0.045]} r={[0.5, 0, 0]} />
        ))}
      </group>
    ))}
  </group>
);

const Balcony: React.FC<{ p: V3; w: number; seed: number; vi?: boolean }> = ({ p, w, seed, vi }) => (
  <group position={p}>
    <P g={box(w, 0.14, 1.0)} m={CONCRETE()} p={[0, 0, 0.5]} />
    <P g={box(w, 0.05, 0.05)} m={IRON()} p={[0, 1.02, 0.98]} />
    {Array.from({ length: Math.round(w / 0.13) }, (_, i) => (
      <P key={i} g={box(0.018, 0.95, 0.018)} m={IRON()} p={[-w / 2 + 0.07 + i * 0.13, 0.54, 0.98]} cast={false} />
    ))}
    {[-1, 1].map((s) => (
      <P key={s} g={box(0.05, 1.0, 1.0)} m={IRON()} p={[s * (w / 2 - 0.025), 0.55, 0.5]} />
    ))}
    {/* potted plants (real models), one or two per balcony; Vi's balcony keeps its middle clear */}
    <Model name={seed % 2 ? "potted_plant_02" : "potted_plant_01"} p={[-w / 2 + 0.45, 0.07, 0.7]} fit={vi ? 0.8 : 0.95} r={[0, seed, 0]} />
    {!vi && seed % 3 !== 0 ? <Model name="potted_plant_04" p={[w / 2 - 0.5, 0.07, 0.75]} fit={0.4} r={[0, seed * 2, 0]} /> : null}
    {vi ? <Model name="potted_plant_02" p={[w / 2 - 0.45, 0.07, 0.7]} fit={0.7} r={[0, 1, 0]} /> : null}
  </group>
);

const TubeHouse: React.FC<{ h: HouseSpec; facing: 1 | -1; z: number; i: number; old?: boolean }> = ({ h, facing, z, i, old }) => {
  const H = h.floors * FLOOR_H;
  return (
    <group position={[h.x, 0, z]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
      <P g={tiledBox(h.w - 0.02, H, 8, 2.2)} m={wallMat(h.wall)} p={[0, H / 2, -4]} />
      {/* a darker, grimier plinth band and a parapet with a water tank */}
      <P g={tiledBox(h.w, 0.5, 0.06, 1.2)} m={pbr("dirty_tiles", { tint: "#b8b0a4", repeat: [1, 1] })} p={[0, 0.25, 0.03]} />
      <P g={box(h.w + 0.04, 0.22, 0.3)} m={CONCRETE()} p={[0, H + 0.05, 0.05]} />
      <mesh geometry={cylG(0.42, 0.42, 1.1, 24)} material={plain("#c8ccd2", 0.25, 0.9, 1)} position={[h.w * 0.22, H + 0.7, -1.2]} castShadow />
      {/* the shop: a dark interior, a real roll-up shutter half up, the sign board */}
      <mesh geometry={box(h.w - 0.6, 2.5, 0.02)} material={plain("#151218", 0.95)} position={[0, 1.25, 0.012]} />
      <group position={[0, 2.5 - 2.4 * 0.42, 0.05]} scale={[(h.w - 0.6) / 1.08, 0.42, 1]}>
        <Model name="rollershutter_door" p={[0, 0, 0]} />
      </group>
      {h.sign && !old ? (
        <group position={[0, 2.85, 0.1]}>
          <P g={box(h.w - 0.4, 0.62, 0.06)} m={plain(h.signBg ?? "#c83a3a", 0.5, 0, 0.4)} />
          <Label text={h.sign} p={[0, 0, 0.035]} w={h.w - 0.6} h={0.5} fg="#fff6e0" bg="none" font={0.34} />
        </group>
      ) : null}
      {h.awning && !old ? <P g={box(h.w - 0.3, 0.04, 1.3)} m={pbr("corrugated_iron", { tint: h.awning, repeat: [1.5, 0.8], metal: 0.3, env: 0.5 })} p={[0, 2.5, 0.65]} r={[0.28, 0, 0]} /> : null}
      {Array.from({ length: h.floors - 1 }, (_, f) => {
        const y = FLOOR_H * (f + 1);
        const isVi = h.x === VI_HOUSE_X && f === 0;
        const balcony = (f + i) % 2 === 0 || isVi;
        return (
          <group key={f}>
            <Shutters p={[0, y + 1.25, 0.015]} w={Math.min(1.9, h.w - 1.2)} h={2.1} c={h.shutter} open={0.25 + 0.5 * hash(i, f)} />
            {balcony ? <Balcony p={[0, y + 0.05, 0]} w={h.w - 0.3} seed={i * 3 + f} vi={isVi} /> : <P g={box(h.w - 0.6, 0.1, 0.25)} m={CONCRETE()} p={[0, y + 0.1, 0.12]} />}
            {!old && hash(i, f + 7) > 0.45 ? <Model name="exterior_aircon_unit" p={[h.w / 2 - 0.62, y + 2.45, 0.2]} fit={0.85} /> : null}
            {/* laundry / stains: a faint dark drip band under every floor slab */}
            <mesh geometry={box(h.w - 0.1, 0.35, 0.005)} material={coreMat("#000000", 1, 0.08)} position={[0, y - 0.15, 0.004]} />
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ wires and poles
const wireGeo = (a: V3, b: V3, sag: number, r: number) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, r, 6, false);
};
const WIRES = (() => {
  const g: THREE.BufferGeometry[] = [];
  for (let span = -2; span < 2; span++) {
    const x0 = POLE[0] + span * 9;
    for (let k = 0; k < 14; k++) {
      const dy = (k % 5) * 0.08 - 0.16 + (hash(k, span) - 0.5) * 0.05;
      const dz = Math.floor(k / 5) * 0.1 - 0.1;
      g.push(wireGeo([x0, WIRE_Y + 0.4 + dy, WIRE_Z + dz], [x0 + 9, WIRE_Y + 0.4 + dy, WIRE_Z + dz], 0.3 + 0.05 * (k % 6) + 0.03 * hash(k, 9), 0.008 + 0.006 * (k % 3)));
    }
  }
  for (let k = 0; k < 7; k++) {
    const x = FAR[k].x + 0.8;
    g.push(wireGeo([x - 1.2, WIRE_Y + 0.25, WIRE_Z], [x, FLOOR_H * 2 + 0.4, FACADE_Z + 0.05], 0.25, 0.01));
    g.push(wireGeo([x - 0.6, WIRE_Y + 0.3, WIRE_Z], [x + 0.6, FLOOR_H * 3 + 0.2, FACADE_Z + 0.05], 0.35, 0.008));
  }
  return g;
})();
const RUBBER = () => plain("#141418", 0.55, 0, 0.6);
const Pole: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <P g={tiledBox(0.26, 7.6, 0.26, 1)} m={CONCRETE()} p={[0, 3.8, 0]} />
    <P g={box(1.2, 0.08, 0.08)} m={IRON()} p={[0, 6.9, 0]} />
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} geometry={torG(0.26 + 0.05 * i, 0.014)} material={RUBBER()} position={[0.05 * i - 0.12, WIRE_Y - 0.05 - 0.11 * i, -0.15]} rotation={[0.3 * i, 0.5 + 0.4 * i, 0.2]} castShadow />
    ))}
    <Model name="modular_electric_cables" p={[0.12, WIRE_Y - 1.0, 0.14]} fit={1.1} r={[0, Math.PI / 2, 0]} />
    <Model name="power_box_01" p={[0, 2.3, 0.16]} fit={0.5} />
  </group>
);

export const RealLoudspeaker: React.FC<{ p: V3; kick?: number }> = ({ p, kick = 0 }) => (
  <group position={p}>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.32, 0, 0.1]} rotation={[0.25, s * 0.5, 0]} scale={1 + 0.08 * kick}>
        <mesh geometry={new THREE.ConeGeometry(0.24, 0.5, 24, 1, true)} material={plain("#c9ccd2", 0.35, 0.8, 1)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.2]} castShadow />
        <mesh geometry={cylG(0.08, 0.08, 0.2, 16)} material={plain("#8a8e96", 0.5, 0.6, 1)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} />
      </group>
    ))}
    <P g={box(0.9, 0.06, 0.06)} m={IRON()} />
  </group>
);

/** a scooter (generic, no brand) with glossy paint and chrome */
export const RealMoto: React.FC<{ p: V3; yaw?: number; c: string }> = ({ p, yaw = 0, c }) => {
  const paint = plain(c, 0.22, 0.1, 1.1);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {[-0.62, 0.62].map((x) => (
        <group key={x} position={[x, 0.27, 0]}>
          <mesh geometry={torG(0.21, 0.07)} material={plain("#18181c", 0.8)} castShadow />
          <mesh geometry={cylG(0.12, 0.12, 0.1, 18)} material={plain("#b8bcc4", 0.25, 1, 1)} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      ))}
      <mesh geometry={new THREE.CapsuleGeometry(0.16, 0.7, 6, 16)} material={paint} position={[-0.15, 0.56, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.95]} castShadow />
      <mesh geometry={new THREE.CapsuleGeometry(0.13, 0.4, 6, 16)} material={plain("#1e1e22", 0.6)} position={[-0.25, 0.76, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.45, 1]} castShadow />
      <mesh geometry={box(0.16, 0.8, 0.34)} material={paint} position={[0.5, 0.66, 0]} rotation={[0, 0, -0.25]} castShadow />
      <mesh geometry={cylG(0.022, 0.022, 0.64, 10)} material={plain("#2a2a30", 0.4, 0.8)} position={[0.62, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={sphG(0.075, 14)} material={plain("#fff6d8", 0.1, 0, 1, "#fff2c8", 0.6)} position={[0.67, 0.93, 0]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={cylG(0.012, 0.012, 0.22, 6)} material={plain("#c0c4cc", 0.2, 1)} position={[0.6, 1.2, s * 0.24]} rotation={[0, 0, 0.3]} />
      ))}
    </group>
  );
};

const RealCart: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <P g={tiledBox(1.1, 0.06, 0.6, 0.6)} m={pbr("wood_table_001", { repeat: [1, 1] })} p={[0, 0.8, 0]} />
    <P g={box(1.1, 0.7, 0.04)} m={plain("#c8342a", 0.4, 0, 0.6)} p={[0, 0.45, 0.28]} />
    <mesh geometry={box(1.0, 0.55, 0.5)} material={plain("#dff4ff", 0.05, 0, 1.2)} position={[0, 1.12, 0]}>
      <meshStandardMaterial attach="material" color="#e8f6ff" roughness={0.05} metalness={0} transparent opacity={0.22} envMapIntensity={1.5} />
    </mesh>
    <P g={box(1.04, 0.04, 0.54)} m={plain("#c9ccd2", 0.3, 0.9)} p={[0, 1.4, 0]} />
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} geometry={new THREE.CapsuleGeometry(0.045, 0.24, 6, 12)} material={plain("#d99a48", 0.7)} position={[-0.35 + (i % 3) * 0.35, 0.93 + Math.floor(i / 3) * 0.1, -0.1 + Math.floor(i / 3) * 0.12]} rotation={[0, 0, Math.PI / 2]} castShadow />
    ))}
    {[-0.4, 0.4].map((x) => (
      <mesh key={x} geometry={torG(0.14, 0.04)} material={plain("#18181c", 0.8)} position={[x, 0.14, 0.3]} />
    ))}
    <Label text="BÁNH MÌ" p={[0, 0.45, 0.31]} w={0.95} h={0.4} fg="#fff6e0" bg="none" font={0.3} />
  </group>
);

// ------------------------------------------------------------------ the street
export const RealStreet: React.FC<{ old?: boolean }> = ({ old = false }) => (
  <group>
    <P g={tiledBox(60, 0.04, 6, 3)} m={pbr("asphalt_02", { tint: "#9a9aa0", normal: 1.4, env: 0.3 })} p={[0, -0.02, 0]} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <P g={tiledBox(60, 0.16, 0.18, 0.6)} m={CONCRETE()} p={[0, 0.06, s * 3.03]} />
        <P g={tiledBox(60, 0.12, 2.1, 1.0)} m={pbr("hexagonal_concrete_paving", { tint: "#e7b3a4", normal: 1.2, env: 0.3 })} p={[0, 0.06, s * 4.15]} />
      </group>
    ))}
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} geometry={box(1.6, 0.005, 0.12)} material={plain("#e8e2d2", 0.7)} position={[-22 + i * 4, 0.003, 0]} receiveShadow />
    ))}
    {/* a few oil stains and patches on the asphalt */}
    {Array.from({ length: 10 }, (_, i) => (
      <mesh key={`st${i}`} geometry={cylG(0.3 + 0.5 * hash(i, 2), 0.3 + 0.5 * hash(i, 2), 0.002, 20)} material={coreMat("#000000", 1, 0.12)} position={[-14 + 3 * i + hash(i) * 2, 0.002, -2 + 4 * hash(i, 5)]} scale={[1.6, 1, 1]} />
    ))}
    {FAR.map((h, i) => (
      <TubeHouse key={`f${i}`} h={h} facing={1} z={FACADE_Z} i={i} old={old} />
    ))}
    {NEAR.map((h, i) => (
      <TubeHouse key={`n${i}`} h={h} facing={-1} z={5.2} i={i + 3} old={old} />
    ))}
    {old
      ? null
      : [-1, 0, 1].map((k) => (
          <Pole key={k} p={[POLE[0] + k * 9, 0, POLE[2]]} />
        ))}
    {old
      ? null
      : WIRES.map((g, i) => (
          <mesh key={i} geometry={g} material={RUBBER()} castShadow />
        ))}
    {/* manhole rim and the dark hole (the cover itself is animated) */}
    <mesh geometry={cylG(0.42, 0.42, 0.03, 32)} material={plain("#3a3a40", 0.5, 0.8)} position={[MANHOLE[0], 0.0, MANHOLE[2]]} receiveShadow />
    <mesh geometry={cylG(0.36, 0.36, 0.032, 32)} material={coreMat("#050407", 1)} position={[MANHOLE[0], 0.002, MANHOLE[2]]} />
    {/* sidewalk life: bikes, monobloc chairs, crates, bins and bags, boxes, a basket, a broom, a utility box */}
    {old ? null : <ModernDressing />}
    <Model name="wicker_basket_01" p={[8.6, 0.12, -4.3]} s={1.6} />
    <Model name="plastic_broom" p={[3.6, 0.12, -4.85]} r={[0.15, 0.3, 0]} />
    <Model name="cardboard_box_01" p={[-9.8, 0.12, -4.5]} r={[0, 0.4, 0]} s={1.4} />
    <Model name="cardboard_box_01" p={[-9.5, 0.47, -4.45]} r={[0, -0.2, 0]} s={1.2} />
    <RealCart p={[6.4, 0.12, -3.55]} yaw={0.1} />
    {/* a street tree */}
    <group position={[10.4, 0.12, -3.5]}>
      <mesh geometry={cylG(0.16, 0.24, 4.2, 12)} material={pbr("concrete_wall_008", { tint: "#6b5446", repeat: [0.5, 2] })} position={[0, 2.1, 0]} castShadow />
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} geometry={sphG(0.9 + 0.4 * hash(i, 3), 16)} material={plain(i % 2 ? "#4c8a3a" : "#5d9a42", 0.85, 0, 0.4)} position={[Math.sin(i * 2.3) * 1.0, 4.4 + 0.6 * hash(i, 4), Math.cos(i * 2.3) * 0.8]} castShadow />
      ))}
    </group>
  </group>
);
const ModernDressing: React.FC = () => (
  <group>
    <RealMoto p={[-1.6, 0.12, -4.2]} yaw={0.35} c="#c8342a" />
    <RealMoto p={[2.6, 0.12, -4.3]} yaw={-0.3} c="#2f5fa8" />
    <RealMoto p={[5.2, 0.12, -4.1]} yaw={0.2} c="#e8e4dc" />
    <RealMoto p={[-3.5, 0.12, 4.3]} yaw={2.9} c="#3d8a86" />
    <RealMoto p={[3.8, 0.12, 4.2]} yaw={3.3} c="#d9a13a" />
    <Model name="plastic_monobloc_chair_01" p={[-3.3, 0.12, -4.4]} r={[0, 0.6, 0]} />
    <Model name="plastic_monobloc_chair_01" p={[7.3, 0.12, -3.8]} r={[0, -0.4, 0]} />
    <Model name="plastic_crate_01" p={[-2.6, 0.12, -4.55]} r={[0, 0.2, 0]} s={1.3} />
    <Model name="plastic_crate_01" p={[-2.6, 0.46, -4.55]} r={[0, -0.1, 0]} s={1.3} />
    <Model name="metal_trash_can" p={[1.1, 0.12, -4.65]} />
    <Model name="trashbag" p={[1.6, 0.12, -4.6]} r={[0, 1.2, 0]} />
    <Model name="trashbag" p={[1.85, 0.12, -4.2]} r={[0, -0.4, 0]} s={0.85} />
    <Model name="utility_box_01" p={[9.6, 0.12, -3.4]} r={[0, 0.2, 0]} />
    <Model name="potted_plant_01" p={[-0.9, 0.12, -4.6]} fit={1.3} />
  </group>
);

// ------------------------------------------------------------------ the ward desk and the notice board, PBR
export const RealDesk: React.FC = () => (
  <group position={DESK}>
    <P g={tiledBox(1.3, 0.04, 0.66, 0.8)} m={pbr("wood_table_001", { repeat: [1, 1], env: 0.4 })} p={[0, DESK_H - 0.02, 0]} />
    {[-1, 1].map((s) => (
      <P key={s} g={box(0.04, DESK_H - 0.04, 0.6)} m={IRON()} p={[s * 0.6, (DESK_H - 0.04) / 2, 0]} />
    ))}
    <P g={box(0.34, 0.03, 0.24)} m={plain("#c9ccd2", 0.35, 0.9, 1)} p={[0.38, DESK_H + 0.015, 0.06]} />
    <mesh geometry={cylG(0.03, 0.03, 0.07, 12)} material={plain("#c83a3a", 0.5)} position={[-0.45, DESK_H + 0.035, -0.18]} castShadow />
    {/* a glass of trà đá on the desk */}
    <mesh geometry={cylG(0.035, 0.03, 0.1, 16)} material={plain("#e8c890", 0.05, 0, 1.2)} position={[-0.3, DESK_H + 0.05, 0.2]} castShadow />
  </group>
);
export const RealNoticeBoard: React.FC<{ stick: number }> = ({ stick }) => {
  const s = stick <= 0 ? 0 : 1 + 0.35 * (1 - Math.min(1, stick)) ** 2;
  return (
    <group position={NOTICE}>
      <P g={box(1.5, 1.05, 0.06)} m={plain("#2a5a3a", 0.8)} p={[0, 0, 0.03]} />
      <P g={tiledBox(1.6, 0.08, 0.1, 0.5)} m={pbr("wood_table_001", {})} p={[0, 0.56, 0.05]} />
      {/* older notices, curling at the corners */}
      <mesh geometry={box(0.36, 0.48, 0.004)} material={plain("#efe6cc", 0.9)} position={[-0.5, 0.12, 0.065]} rotation={[0, 0, 0.05]} />
      <mesh geometry={box(0.3, 0.4, 0.004)} material={plain("#e6eef0", 0.9)} position={[0.52, -0.15, 0.065]} rotation={[0, 0, -0.07]} />
      {stick > 0 ? (
        <group position={[0, -0.02, 0.075]} scale={s} rotation={[0, 0, 0.06 * (1 - Math.min(1, stick))]}>
          <mesh geometry={box(1.24, 0.82, 0.01)} material={plain("#fbf6ea", 0.85)} castShadow />
          <Label text="THƯỞNG" p={[0, 0.2, 0.008]} w={1.15} h={0.34} fg="#c0281e" bg="none" font={0.3} />
          <Label text="5.000Đ / 1 ĐUÔI CHUỘT" p={[0, -0.17, 0.008]} w={1.2} h={0.3} fg="#1a1416" bg="none" font={0.155} />
        </group>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ the real rat (Poly Haven street_rat), scuttling
/** the model is ~15 cm along its local z; turned so yaw 0 faces +x like the cartoon rat */
export const RealRat: React.FC<RatState & { noTail?: boolean; cut?: number }> = ({ p, yaw, phase, s = 1, scared = 0, noTail }) => {
  const bob = Math.abs(Math.sin(phase)) * 0.012 * s;
  const roll = Math.sin(phase) * 0.08;
  const pitch = Math.sin(phase * 2) * 0.05 - 0.1 * scared;
  // the model's nose points along its local +z and the tail along -z: turned so yaw 0 runs toward +x
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[roll, Math.PI / 2, -pitch]} scale={1.55 * s * (1 + 0.04 * Math.sin(phase * 2))}>
        {/* a chunkier body than the model's slim rat (x = width, y = height): it reads from above too */}
        <group scale={[1.6, 1.3, 1]}>
          <Model name={noTail ? "street_rat_notail" : "street_rat"} p={[0, 0, 0]} glow="#3a2618" />
        </group>
      </group>
      {/* a small contact shadow along the body */}
      <mesh geometry={cylG(0.05 * s, 0.05 * s, 0.002, 16)} material={coreMat("#000000", 1, 0.3)} position={[0.02 * s, 0.003 - bob, 0]} scale={[2.6, 1, 1]} />
    </group>
  );
};
