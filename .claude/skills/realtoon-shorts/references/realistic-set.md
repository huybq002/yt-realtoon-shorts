# The near-realistic set

Toon characters in a realistic set is what made the reference look expensive. In three.js (WebGL, headless Chrome)
we get close with four things; no GI, volumetrics or film-quality models, so say so to the user when they compare.

## 1. Assets (CC0, Poly Haven)
`src/real/assets.json` lists Poly Haven ids; `scripts/fetch_polyhaven.py <project>` downloads 1k textures, 1k glTF
models and a 1k HDRI into `public/ph/` (writes a CC0 LICENSE.txt). `--list "chair|plant|rat"` searches the catalog.
Good finds for a Vietnamese street: `street_rat`, `plastic_monobloc_chair_01`, `plastic_crate_01`, `potted_plant_0x`,
`exterior_aircon_unit`, `modular_electric_cables`, `power_box_01`, `metal_trash_can`, `trashbag`, `cardboard_box_01`,
`plastic_broom`, `wicker_basket_01`, `rollershutter_door`; textures `asphalt_02`, `hexagonal_concrete_paving`,
`painted_plaster_wall` (tint it per house), `corrugated_iron`, `wood_table_001`, `concrete_wall_008`, `dirty_tiles`;
HDRI `urban_street_01`. Not on Poly Haven: motorbikes, Vietnamese tube houses, loudspeakers, banknotes: build them
(RealPho.tsx has scooters, tube houses, wires, a ward loudspeaker, a bánh mì cart).

## 2. Materials and geometry (src/real/real.tsx)
- `pbr(set, {tint, repeat, rough, metal, normal, env})`: color + normal + roughness maps, cached.
- `tiledBox(w, h, d, tileMeters)`: UVs scaled per face so tiles and bricks keep their real size on any box.
- `plain(color, rough, metal, env, emissive, ei)`: paint, plastic, chrome, glass.
- `Model name p r s|fit glow`: a glTF prop; `fit` scales the largest side to meters; `glow` lifts a dark model.
- `street_rat_notail`: the rat with its tail geometry removed at load (local z < RAT_TAIL_CUT). Clipping planes
  did not work through the post pipeline; cut the geometry instead.
- `CityEnv`: the HDRI as image-based light and reflections (`scene.environment`); the painted sky stays the background.
- Check a model's orientation in a close still before using it in crowds (the rat's nose is its local +z; our first
  version ran them tail first).

## 3. Light and grade (the mood objects in the example's RatShort.tsx)
Start from the engine's `day` mood and change: outline **off** for the set, hemi ~0.6, key ~6.2 warm, fill ~0.2,
fog lighter, lift dark (#0e0a10), contrast ~1.26, saturation ~1.1, vignette 0.3; View exposure ~0.16, CityEnv ~0.55.
Measure: pixel L* mean 40-52, p5 15-25, p95 ≤ 90. Our passes: first 57/52/63 (flat and washed), then 30/2/76 (too dark),
then 52/20/92 (good, highlights a little hot). Dusk and an old-photo "sepia" (saturation 0.12, warm tints, grain 0.45,
vignette 0.55, modern dressing hidden) give the explanation and the historical ending their own look.

## 4. Readability of small things on a phone
- Rats from above vanished as slivers: scale the body wider (1.6 × 1.3), add a small contact shadow along the body,
  lift with emissive `#3a2618`, and move them in lanes (conga lines read as a swarm).
- Money: a fanned top of three notes with a big printed value; a paper band. No real banknote art.
- A held object (a rat held by the scruff, scissors) needs to be ~1.5-2.5× real size and in front of the chest.
- Bags of tails: a trash-bag model, not a sphere with a ring (it read as a kettlebell).
- A heap of 500 thin tubes reads as hay/noodles; acceptable, but thicker, darker-tipped tails would read better.
- Signs: the text is an unlit label on a lit board, so the sun can't wash it out.
