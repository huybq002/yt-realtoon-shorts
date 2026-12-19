// The realistic set layer (realtoon-shorts): CC0 assets from Poly Haven (public/ph, see its LICENSE.txt):
// PBR textures (color + normal + roughness), a city HDRI for image-based light and reflections, and glTF props.
// Everything loads once, up front, under one delayRender, so no frame ever renders with a missing texture.
// The cartoon cast stays toon-shaded (the realistic set + simple characters mix of the sample analysis).
import React, { useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { continueRender, delayRender, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import type { V3 } from "../inkbeat/types";

import ASSET_LIST from "./assets.json";

// the asset lists live in assets.json, shared with scripts/fetch_polyhaven.py (add a set or model there, re-run it)
export const TEX_SETS = ASSET_LIST.textures as readonly string[];
export type TexSet = string;
export type ModelOrVariant = ModelName | "street_rat_notail";
export const MODELS = ASSET_LIST.models as readonly string[];
export type ModelName = string;

type TexMaps = { diff: THREE.Texture; nor: THREE.Texture; rough: THREE.Texture };
const ASSETS: { tex: Partial<Record<TexSet, TexMaps>>; models: Partial<Record<ModelOrVariant, THREE.Group>>; hdr: THREE.DataTexture | null } = { tex: {}, models: {}, hdr: null };

/** a copy of a model with every triangle behind local z = zCut removed (the rat's tail runs along -z) */
const cutBehind = (src: THREE.Group, zCut: number) => {
  const g = src.clone(true);
  g.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = mesh.geometry.clone();
    const pos = geo.attributes.position;
    const idx = geo.index ? Array.from(geo.index.array) : Array.from({ length: pos.count }, (_, i) => i);
    const keep: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const zs = [pos.getZ(idx[i]), pos.getZ(idx[i + 1]), pos.getZ(idx[i + 2])];
      if (Math.min(...zs) > zCut) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    geo.setIndex(keep);
    mesh.geometry = geo;
  });
  return g;
};

let loadP: Promise<void> | null = null;
const loadAll = () => {
  if (loadP) return loadP;
  const tl = new THREE.TextureLoader();
  const gl = new GLTFLoader();
  const tex = (url: string, color: boolean) =>
    tl.loadAsync(url).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      return t;
    });
  const jobs: Promise<unknown>[] = [];
  for (const s of TEX_SETS) {
    jobs.push(
      Promise.all([tex(staticFile(`ph/tex/${s}_diff.jpg`), true), tex(staticFile(`ph/tex/${s}_nor.jpg`), false), tex(staticFile(`ph/tex/${s}_rough.jpg`), false)]).then(([diff, nor, rough]) => {
        ASSETS.tex[s] = { diff, nor, rough };
      }),
    );
  }
  for (const m of MODELS) {
    jobs.push(
      gl.loadAsync(staticFile(`ph/models/${m}/${m}_1k.gltf`)).then((g) => {
        g.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });
        ASSETS.models[m] = g.scene;
        if (m === "street_rat") ASSETS.models.street_rat_notail = cutBehind(g.scene, RAT_TAIL_CUT);
      }),
    );
  }
  jobs.push(
    new RGBELoader().loadAsync(staticFile(`ph/hdri/${ASSET_LIST.hdri}_1k.hdr`)).then((t) => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      ASSETS.hdr = t;
    }),
  );
  loadP = Promise.all(jobs).then(() => undefined);
  return loadP;
};

/** wait for every asset (call once at the top of the composition) */
export const useRealAssets = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("poly haven assets", { timeoutInMilliseconds: 200000 }));
  React.useEffect(() => {
    loadAll().then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [h]);
  return ready;
};

// ------------------------------------------------------------------ PBR materials (cached by their parameters)
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export type PbrOpts = { tint?: string; repeat?: [number, number]; rough?: number; metal?: number; normal?: number; env?: number; rot?: number };
export const pbr = (set: TexSet, o: PbrOpts = {}): THREE.MeshStandardMaterial => {
  const key = `${set}|${JSON.stringify(o)}`;
  let m = matCache.get(key);
  if (m) return m;
  const t = ASSETS.tex[set];
  if (!t) throw new Error(`texture set ${set} not loaded`);
  const rep = o.repeat ?? [1, 1];
  const clone = (x: THREE.Texture) => {
    const c = x.clone();
    c.repeat.set(rep[0], rep[1]);
    c.rotation = o.rot ?? 0;
    c.needsUpdate = true;
    return c;
  };
  m = new THREE.MeshStandardMaterial({
    map: clone(t.diff),
    normalMap: clone(t.nor),
    roughnessMap: clone(t.rough),
    color: new THREE.Color(o.tint ?? "#ffffff"),
    roughness: o.rough ?? 1,
    metalness: o.metal ?? 0,
    normalScale: new THREE.Vector2(o.normal ?? 1, o.normal ?? 1),
    envMapIntensity: o.env ?? 0.6,
  });
  matCache.set(key, m);
  return m;
};
/** a plain (untextured) PBR material, for paint, plastic and glass */
export const plain = (color: string, rough = 0.6, metal = 0, env = 0.6, emissive?: string, ei = 0): THREE.MeshStandardMaterial => {
  const key = `plain|${color}|${rough}|${metal}|${env}|${emissive}|${ei}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: env, emissive: emissive ?? "#000000", emissiveIntensity: ei });
    matCache.set(key, m);
  }
  return m;
};

/** a mesh with a PBR material */
export const P: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3 | number; cast?: boolean; recv?: boolean }> = ({ g, m, p, r, s, cast = true, recv = true }) => (
  <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow={cast} receiveShadow={recv} />
);

/** a box whose texture repeats by its size (meters per tile `tile`), so bricks and tiles keep their real scale */
const boxCache = new Map<string, THREE.BoxGeometry>();
export const tiledBox = (w: number, h: number, d: number, tile: number) => {
  const key = `${w}|${h}|${d}|${tile}`;
  let g = boxCache.get(key);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d);
  // scale each face's UVs to its size in tiles (box UVs are 0..1 per face; faces: +x,-x,+y,-y,+z,-z, 4 verts each)
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const faces: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * faces[f][0]) / tile, (uv.getY(i) * faces[f][1]) / tile);
    }
  }
  uv.needsUpdate = true;
  boxCache.set(key, g);
  return g;
};

// ------------------------------------------------------------------ models
/** a glTF prop: `s` scales it, `fit` (meters) scales its largest bounding-box side to that size instead */
const bboxCache = new Map<string, THREE.Box3>();
const glowCache = new Map<string, THREE.Material>();
/** where the rat's body ends along its local z (the tail runs from here to -0.11): a short stump stays */
export const RAT_TAIL_CUT = -0.045;
export const Model: React.FC<{ name: ModelOrVariant; p: V3; r?: V3; s?: number | V3; fit?: number; glow?: string; clip?: THREE.Plane }> = ({ name, p, r, s = 1, fit, glow, clip }) => {
  const src = ASSETS.models[name];
  const clone = React.useMemo(() => {
    if (!src) return null;
    const c = src.clone(true);
    if (clip) {
      // per-instance materials with a clipping plane (the plane object is updated by the caller every frame)
      c.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const m = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (glow) {
          m.emissive = new THREE.Color(glow);
          m.emissiveIntensity = 1;
        }
        m.clippingPlanes = [clip];
        m.clipShadows = true;
        mesh.material = m;
      });
      return c;
    }
    if (glow) {
      // lift dark models off a dark ground: a little emissive in the given color (materials cached per source)
      c.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const m0 = mesh.material as THREE.MeshStandardMaterial;
        const key = `${m0.uuid}|${glow}`;
        let m = glowCache.get(key) as THREE.MeshStandardMaterial | undefined;
        if (!m) {
          m = m0.clone();
          m.emissive = new THREE.Color(glow);
          m.emissiveIntensity = 1;
          glowCache.set(key, m);
        }
        mesh.material = m;
      });
    }
    return c;
  }, [src, glow, clip]);
  if (!clone || !src) return null;
  let sc: number | V3 = s;
  if (fit) {
    let b = bboxCache.get(name);
    if (!b) {
      b = new THREE.Box3().setFromObject(src);
      bboxCache.set(name, b);
    }
    const sz = b.getSize(new THREE.Vector3());
    sc = fit / Math.max(sz.x, sz.y, sz.z);
  }
  return <primitive object={clone} position={p} rotation={r} scale={sc} />;
};
/** the bounding box of a model at scale 1 (to place it on the ground or size it) */
export const modelBox = (name: ModelName) => {
  const src = ASSETS.models[name];
  return src ? new THREE.Box3().setFromObject(src) : new THREE.Box3();
};

/** turn on per-material clipping planes (the tailless rats) */
export const ClipOn: React.FC = () => {
  const { gl } = useThree();
  gl.localClippingEnabled = true; // set during render, so the very first frame already clips
  return null;
};

/** image-based light from the city HDRI (reflections + soft fill); the painted sky dome stays the background */
export const CityEnv: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const { gl, scene } = useThree();
  React.useEffect(() => {
    if (!ASSETS.hdr) return;
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(ASSETS.hdr);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
};
