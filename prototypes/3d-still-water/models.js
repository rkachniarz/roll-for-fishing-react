// The prototype's 3D models: every fish of the game as a low-poly body built from its own shape
// (src/scene/fish-shapes.js through shapeOf, src/scene/fish-art.js), and the bobber, a float with
// a quill after the 2D game's (src/scene/sprites.js BOBBER_CLOSE).
//
// A fish: rings of eight round its centre line, the back's height, the belly's depth and the
// width from above taken from its shape at each ring; a tail, a dorsal and an anal fin as flat
// cards; two pectoral fins that paddle. Its texture is the game's own side view of it
// (`sideGrid`, frame 0, no outline: the icon's colours, its pattern, its eye, its fins), laid on
// the body from the side, so the back reads from above as the back band of the icon and the
// fins' own pixels cut their outline (a texel with nothing in it is not drawn). One draw call a
// fish, some 200 triangles.
//
// The swim is in the vertex shader: the body wave and the tail's beat (bodyOf's bend, as the
// 2D fish swim), a bend into a turn, the pectorals' paddle. The fragment shader lights it flat
// (the face's own normal) and lays the water's colour over it by how deep it is (`murk`), so a
// fish lifted out of the water shows its own colours.

import * as THREE from 'three';
import { shapeOf, sideGrid, iconColours } from '../../src/scene/fish-art.js';
import { PRESETS } from '../../src/scene/fish-shapes.js';
import { iconName } from '../../src/scene/icons.js';
import { BOBBER_COLOURS } from './palette.js';

// ---------- Fish ----------

/** Catmull-Rom through points by u (fish-art.js's `curve`, which it doesn't export). */
function curve(pts, u) {
  if (u <= pts[0][0]) return pts[0][1];
  if (u >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  let i = 0;
  while (pts[i + 1][0] < u) i++;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(pts.length - 1, i + 2)];
  const t = (u - p1[0]) / (p2[0] - p1[0]);
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
}

/** A fish with no shape of its own (a placeholder): the carp's body in its icon's colours. */
function fallbackShape(species) {
  const icon = iconName({ kind: 'fish', id: species });
  return { tailLen: 0.32, tailSpread: 0.25, tail: 'fork', gill: 0.3, snout: 0, deep: 1, swim: 'body', wide: 0.6, ...PRESETS.carp, len: 36, colours: iconColours(icon), icon, placeholder: true };
}

/** Where along the body the fish turns about (and its model's origin), in body lengths. */
const PIVOT = 0.4;
/** The rings along the body, in body lengths from the snout. */
const RINGS = [0.015, 0.06, 0.13, 0.22, 0.33, 0.45, 0.58, 0.7, 0.81, 0.91, 1];
/** Round a ring: from the back (0) round to the belly (4) and back up the other side. */
const AROUND = 8;

const modelCache = new Map();

/**
 * A species' model: its geometry (in the side view's pixels, head toward +x, the origin at PIVOT
 * on the centre line) and its texture, made once.
 * @param {string} species
 */
export function fishModel(species) {
  if (modelCache.has(species)) return modelCache.get(species);
  let s = shapeOf(species);
  if (!s || s.body === 'axolotl' || s.disc) s = fallbackShape(species);
  const grid = sideGrid(s, 0, { outline: false });
  const W = grid[0].length;
  const H = grid.length;

  // The side view's own measures (sideGrid's), so the texture lies where it was drawn.
  const T = s.tailLen;
  const Lb = s.len / (1 + T);
  const deep = s.deep ?? 1;
  const top = (u) => curve(s.top, u) * deep * Lb;
  const bottom = (u) => curve(s.bottom, u) * deep * Lb;
  const widthPts = s.above?.width ?? PRESETS.carp.above.width;
  const half = (u) => Math.max(0.4, curve(widthPts, u) * Lb * (s.wide ? s.wide / 0.6 : 1));
  const finTop = Math.max(0, ...(s.dorsal ?? []).map((f) => f.h)) * Lb;
  const spread = s.tailSpread * Lb;
  const c0 = Math.ceil(Math.max(top(0.45) + finTop, spread)) + 4;
  const x0 = 1.5;
  const centre = (u) => c0 + (s.snout ?? 0) * Lb * Math.max(0, 1 - u / 0.25) ** 2;

  /** The texture's uv for a point of the side view, in its pixels (x along from the left, y down). */
  const uvOf = (gx, gy) => [gx / W, 1 - gy / H];
  /** A point of the model for u along the body and dy above the centre line (side-view pixels). */
  const X = (u) => (PIVOT - u) * Lb;

  const pos = [];
  const uv = [];
  const along = [];
  const flap = [];
  const solid = [];
  const tri = (a, b, c, isSolid = 1) => {
    for (const v of [a, b, c]) {
      pos.push(v.p[0], v.p[1], v.p[2]);
      uv.push(v.uv[0], v.uv[1]);
      along.push(v.u);
      flap.push(v.flap ?? 0);
      solid.push(isSolid);
    }
  };

  // The body: rings, each a point at the back, the belly and the sides between.
  const ring = (u) => {
    const t = top(u);
    const b = bottom(u);
    const w = half(u);
    const cy = centre(u);
    const pts = [];
    for (let k = 0; k < AROUND; k++) {
      const a = (k / AROUND) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      // A little fuller than an ellipse, as a fish's flank is.
      const y = (c >= 0 ? t : b) * Math.sign(c) * Math.abs(c) ** 0.85;
      const z = w * Math.sign(sn) * Math.abs(sn) ** 0.8;
      const gx = x0 + u * Lb;
      // A hair inside the drawn edge, so the back's and belly's rows are never a blank texel.
      const gy = cy - y * 0.9;
      pts.push({ p: [X(u), (c0 - cy) + y, z], uv: uvOf(gx, gy), u });
    }
    return pts;
  };
  const rings = RINGS.map(ring);
  // The snout: a point at the front, on the centre line.
  const snout = { p: [X(0), c0 - centre(0), 0], uv: uvOf(x0 + 0.5, centre(0)), u: 0 };
  for (let k = 0; k < AROUND; k++) tri(snout, rings[0][(k + 1) % AROUND], rings[0][k]);
  for (let r = 0; r < rings.length - 1; r++) {
    for (let k = 0; k < AROUND; k++) {
      const a = rings[r][k];
      const b = rings[r][(k + 1) % AROUND];
      const c = rings[r + 1][k];
      const d = rings[r + 1][(k + 1) % AROUND];
      tri(a, b, c);
      tri(b, d, c);
    }
  }
  // The tail's root, closed.
  const last = rings[rings.length - 1];
  const rootMid = { p: [X(1), c0 - centre(1), 0], uv: uvOf(x0 + Lb - 0.5, centre(1)), u: 1 };
  for (let k = 0; k < AROUND; k++) tri(rootMid, last[k], last[(k + 1) % AROUND]);

  // Flat cards whose texels cut their outline: the tail, the dorsal and anal fins.
  const card = (u0, u1, yTop0, yTop1, yBot0, yBot1) => {
    const v = (u, dy) => ({ p: [X(u), c0 - centre(u) + dy, 0], uv: uvOf(x0 + u * Lb, centre(u) - dy), u });
    const a = v(u0, yTop0);
    const b = v(u1, yTop1);
    const c = v(u1, yBot1);
    const d = v(u0, yBot0);
    tri(a, b, c, 0);
    tri(a, c, d, 0);
  };
  const S = spread + 1;
  card(1 - 0.5 / Lb, 1 + T + 1.5 / Lb, bottom(1) + 1, S, -bottom(1) - 1, -S);
  for (const f of s.dorsal ?? []) {
    if (f.shape === 'adipose') continue;
    card(f.from, f.to + 0.03, top(f.from) + f.h * Lb + 1.5, top(f.to + 0.03) + f.h * Lb + 1.5, top(f.from) * 0.7, top(f.to + 0.03) * 0.7);
  }
  for (const f of s.anal ?? []) card(f.from, f.to + 0.03, -bottom(f.from) * 0.7, -bottom(f.to + 0.03) * 0.7, -bottom(f.from) - f.h * Lb - 1.5, -bottom(f.to + 0.03) - f.h * Lb - 1.5);

  // The pectoral fins: a flat triangle each side, swept back; their tips paddle.
  if (s.pectoral) {
    const u = s.pectoral.at;
    const len = Math.max(0.1, s.pectoral.len) * Lb * 1.2;
    // A texel of the fins' own colour, wherever the side view has one.
    let finUv = uvOf(x0 + Lb * 0.5, centre(0.5));
    found: for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === s.colours.fin) { finUv = uvOf(x + 0.5, y + 0.5); break found; }
    for (const sd of [1, -1]) {
      const w = half(u) * 0.85;
      const y = c0 - centre(u) - bottom(u) * 0.45;
      const a = { p: [X(u), y, sd * w], uv: finUv, u };
      const b = { p: [X(u) - len * 0.5, y, sd * w], uv: finUv, u: u + 0.06 };
      const c = { p: [X(u) - len * 0.8, y - len * 0.15, sd * (w + len * 0.65)], uv: finUv, u: u + 0.1, flap: sd };
      tri(a, b, c, 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  geo.setAttribute('flap', new THREE.Float32BufferAttribute(flap, 1));
  geo.setAttribute('solid', new THREE.Float32BufferAttribute(solid, 1));
  geo.computeBoundingSphere();

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  grid.forEach((row, y) =>
    row.forEach((col, x) => {
      if (!col) return;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }),
  );
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;

  const out = {
    geometry: geo,
    texture: tex,
    /** Length, tail and all, in the model's units. */
    len: s.len,
    Lb,
    eel: s.swim === 'eel',
    stiff: s.swim === 'stiff',
    colours: s.colours,
    placeholder: !!s.placeholder,
    triangles: pos.length / 9,
  };
  modelCache.set(species, out);
  return out;
}

/** Every colour of a species' model, for the palette snap: its icon's six and a shade darker of each. */
export function fishColours(species) {
  const s = shapeOf(species) ?? fallbackShape(species);
  const base = Object.values(s.colours).filter((c) => typeof c === 'string' && c.startsWith('#'));
  const dark = base.map((h) => '#' + new THREE.Color(h).multiplyScalar(0.7).getHexString());
  return [...base, ...dark];
}

/**
 * A fish's material: its texture, the swim in the vertex shader, flat light and the water over
 * it. One per fish (its uniforms are its own).
 * @param {ReturnType<typeof fishModel>} model
 */
export function fishMaterial(model, shared) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      map: { value: model.texture },
      phase: { value: 0 },
      amp: { value: 0.5 },
      bendTurn: { value: 0 },
      paddle: { value: 0 },
      Lb: { value: model.Lb },
      eel: { value: model.eel ? 1 : 0 },
      murk: { value: 0.3 },
      dim: { value: 1 },
      fallback: { value: new THREE.Color(model.colours.flank ?? '#8a8f86') },
      waterTint: shared.waterTint,
      sunDir: shared.sunDir,
      sunCol: shared.sunCol,
      ambient: shared.ambient,
    },
    vertexShader: `
      attribute float along; attribute float flap; attribute float solid;
      uniform float phase, amp, bendTurn, paddle, Lb, eel;
      varying vec2 vUv; varying vec3 vWorld; varying float vSolid;
      void main(){
        vUv = uv; vSolid = solid;
        vec3 p = position;
        float u = along;
        float side;
        if (eel > 0.5) side = 2.4 * (Lb / 36.0) * min(1.0, u + 0.2) * sin(phase - u * 6.2832);
        else { float a = max(0.0, (u - 0.39) / 0.61); side = 2.6 * (Lb / 36.0) * pow(a, 1.7) * sin(phase - a * 2.2); }
        // Into a turn the body curves, nose and tail to the same side.
        side = side * amp + bendTurn * Lb * (u - ${PIVOT.toFixed(2)}) * (u - ${PIVOT.toFixed(2)});
        p.z += side;
        // The pectorals' tips paddle up and down.
        p.y += flap * flap * paddle * Lb * 0.06;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 waterTint, sunDir, sunCol, ambient; uniform float murk, dim; uniform vec3 fallback;
      varying vec2 vUv; varying vec3 vWorld; varying float vSolid;
      void main(){
        vec4 t = texture2D(map, vUv);
        if (t.a < 0.5) { if (vSolid < 0.5) discard; t.rgb = fallback; }
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        if (n.y < 0.0) n = -n;
        float d = max(0.0, dot(n, sunDir));
        vec3 c = t.rgb * (ambient + sunCol * d) * dim;
        // The water over it: deeper is more the water's colour; out of the water, none.
        float under = clamp(-vWorld.y, 0.0, 3.0);
        float k = clamp(murk + under * 0.28, 0.0, 0.92) * step(0.0, -vWorld.y);
        gl_FragColor = vec4(mix(c, waterTint, k), 1.0);
      }`,
  });
}

// ---------- The bobber ----------

/**
 * The float's profile, bottom to top, in the model's units (the old float was 1 across): the 2D
 * bobber's colours (BOBBER_CLOSE), each segment's colour beside it, but taller and leaner than its
 * proportions (the owner, 2026-12-19): the float a tenth narrower (0.9 across) and the quill above
 * it about a seventh longer, so it stands about 22% taller for its width. The float sits on the
 * water a little under its middle.
 */
const PROFILE = [
  [0.0, -0.26, 'rimDark'],
  [0.18, -0.25, 'rim'],
  [0.38, -0.17, 'floatShade'],
  [0.45, -0.04, 'float'],
  [0.42, 0.08, 'float'],
  [0.31, 0.15, 'rim'],
  [0.05, 0.18, 'quill'],
  [0.04, 0.54, 'feather'],
  [0.13, 0.7, 'feather'],
  [0.17, 0.95, 'feather'],
  [0.14, 1.18, 'feather'],
  [0.06, 1.36, 'featherDark'],
  [0.0, 1.42, null],
];
/** Where the water meets the float, in the model's units (its bottom at PROFILE[0]). */
export const BOBBER_WATERLINE = -0.06;
/** The model's height and width, in its units. */
export const BOBBER_SIZE = { h: 1.68, w: 0.9, bottom: -0.26 };
/** The quill's tip, in the model's units, where the line is tied. */
export const BOBBER_TOP = 1.42;

/** The bobber's model: one lathe, its colours from a pixel texture (8 round, a row a segment). */
export function bobberModel() {
  const pts = PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  const ROUND = 8;
  const geo = new THREE.LatheGeometry(pts, ROUND).toNonIndexed();
  const rows = PROFILE.length - 1;
  const c = document.createElement('canvas');
  c.width = ROUND;
  c.height = rows;
  const g = c.getContext('2d');
  for (let j = 0; j < rows; j++) {
    const name = PROFILE[j][2];
    for (let i = 0; i < ROUND; i++) {
      let col = BOBBER_COLOURS[name];
      // The feather's lit stripe, as the 2D sprite's R column.
      if (name === 'feather' && (i === 1 || i === 2)) col = BOBBER_COLOURS.featherLight;
      if (name === 'float' && i === 2 && j === 3) col = BOBBER_COLOURS.quill;
      g.fillStyle = col;
      g.fillRect(i, rows - 1 - j, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  // Its own uv: lathe's u round, v the segment's middle row (no row bleeds into the next).
  const uv = geo.attributes.uv;
  const p = geo.attributes.position;
  for (let f = 0; f < p.count; f += 3) {
    let vs = 0;
    for (let k = 0; k < 3; k++) vs += uv.getY(f + k);
    // The segment: the lower of its two profile rows.
    const minV = Math.min(uv.getY(f), uv.getY(f + 1), uv.getY(f + 2));
    const seg = Math.min(rows - 1, Math.round(minV * rows));
    const us = (uv.getX(f) + uv.getX(f + 1) + uv.getX(f + 2)) / 3;
    for (let k = 0; k < 3; k++) uv.setXY(f + k, us, (seg + 0.5) / rows);
  }
  geo.computeVertexNormals();
  return { geometry: geo, texture: tex, triangles: p.count / 3 };
}
