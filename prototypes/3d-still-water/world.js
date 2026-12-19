// The still water as a 3D plan (a block-out): the bank the player stands on, the pond as an
// ellipse of water over a muddy bed, the reed bed along the far shore, the wooded hill behind
// it, the leaning birch on the left, a log and sticks in the water, floating leaves and the
// beech spray hanging in from the top right, after docs/design/photo-autumn-pond.jpg and
// src/scene/pond.js, in the season's palette (palette.js: summer's by default, after
// photo-summer-pond.png, or autumn's). The weather's hold on it is ENV: cloud shadows over the
// ground and the water, the wind in the ripples and in the reeds' and grass's sway, the sun's
// glitter (weather.js sets it every frame).
//
// Also the one bridge between the engine's water and the 3D water: `toWorld` / `toEngine`.
// The engine's water box (content/locations/lake.json, still water: 40..216 × 128..185) is laid
// on the water in front of the player as a wedge: its far row 40 m out, its near row at the
// player's feet, its columns across the close-up's view (`toWorld`). The close-up sees the
// whole box; the wider views see it as part of the pond.
//
// Cosmetic randomness only, from a seeded stream (D4): nothing here decides an outcome.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POND } from './palette.js';

/** The palette being built in: the season's (palette.js), set by buildWorld. */
let P = POND;

// ---------- The weather's hold on the scene (set by weather.js every frame) ----------

/**
 * Uniforms the ground, the trees, the reeds and the water share with the weather: the time,
 * the wind (its strength, 0.15 calm to 1.8 a gale, and where it blows), the cloud shadows
 * drifting over (their offset and how much of the ground they cover), the sun's direction and how
 * much it glitters on the water.
 */
export const ENV = {
  time: { value: 0 },
  wind: { value: 0.4 },
  windDir: { value: new THREE.Vector2(1, 0) },
  cloudOff: { value: new THREE.Vector2() },
  cloudCover: { value: 0 },
  sunDir: { value: new THREE.Vector3(0.3, 0.8, -0.5).normalize() },
  glitter: { value: 0 },
};

/** The cloud shadows as GLSL: a slow noise over the ground, dark where it passes a threshold. */
const CLOUD_GLSL = `
  uniform vec2 cloudOff; uniform float cloudCover;
  float cHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(cHash(i), cHash(i + vec2(1.0, 0.0)), f.x), mix(cHash(i + vec2(0.0, 1.0)), cHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float cloudShade(vec2 xz){
    if (cloudCover <= 0.001) return 1.0;
    vec2 q = xz + cloudOff;
    float n = cNoise(q * 0.03) * 0.65 + cNoise(q * 0.075 + 17.0) * 0.35;
    float s = smoothstep(1.0 - cloudCover - 0.03, 1.0 - cloudCover + 0.03, n);
    return 1.0 - s * 0.26;
  }`;

/**
 * Teaches a Lambert material the weather: cloud shadows over it, and, for reeds and grass
 * (`sway` > 0), a sway in the wind, more the higher up the blade and the stronger the wind, in
 * gusts that cross the bed.
 * @param {THREE.Material} mat
 * @param {number} sway  How far the tops bend, per metre of height, in a strong wind.
 */
function weathered(mat, sway = 0) {
  // Each sway its own program: three keys programs by onBeforeCompile's source, the same for all.
  mat.customProgramCacheKey = () => `weathered-${sway}`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cloudOff: ENV.cloudOff, cloudCover: ENV.cloudCover, time: ENV.time, wind: ENV.wind, windDir: ENV.windDir });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time, wind; uniform vec2 windDir; varying vec2 vCloudXZ;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 cw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          cw = instanceMatrix * cw;
        #endif
        cw = modelMatrix * cw;
        vCloudXZ = cw.xz;
        ${
          sway > 0
            ? `{ float gust = 0.55 + 0.45 * sin(time * 0.9 - dot(cw.xz, windDir) * 0.25);
                 float bend = ${sway.toFixed(3)} * wind * gust * max(0.0, transformed.y) * (1.0 + 0.25 * sin(time * 3.1 + cw.x * 1.7 + cw.z));
                 mat3 toLocal = mat3(1.0);
                 #ifdef USE_INSTANCING
                   toLocal = inverse(mat3(modelMatrix) * mat3(instanceMatrix));
                 #else
                   toLocal = inverse(mat3(modelMatrix));
                 #endif
                 transformed += toLocal * vec3(windDir.x, 0.0, windDir.y) * bend; }`
            : ''
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${CLOUD_GLSL}\nvarying vec2 vCloudXZ;`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vCloudXZ);\n#include <opaque_fragment>');
  };
  return mat;
}

/** The pond: an ellipse of water. The player's bank is at its near edge (z = +1). */
export const POND_SHAPE = { cx: 0, cz: -24, rx: 30, rz: 25 };
/** Where the player stands, and the bank's height there. */
export const PLAYER = { x: 0, z: 1.9 };
/** Eye height above the bank. */
const EYE = 1.62;

// ---------- Noise (cosmetic, seeded) ----------

/** A value-noise field from a seeded rng: smooth, cheap, repeatable. */
function makeNoise(rng) {
  const N = 64;
  const grid = Array.from({ length: N * N }, () => rng.next());
  const at = (i, j) => grid[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, z) => {
    const i = Math.floor(x);
    const j = Math.floor(z);
    const fx = s(x - i);
    const fz = s(z - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * fx;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx;
    return a + (b - a) * fz;
  };
}

/** How far a point is out from the pond's middle, 1 on its shore. */
export function pondDistance(x, z) {
  return Math.hypot((x - POND_SHAPE.cx) / POND_SHAPE.rx, (z - POND_SHAPE.cz) / POND_SHAPE.rz);
}

let noise = (x, z) => 0.5;

/** The ground's height: the pond's bed under the water, the banks, the hill behind the far shore. */
export function groundHeight(x, z) {
  const d = pondDistance(x, z);
  const n = noise(x * 0.18, z * 0.18) - 0.5;
  if (d < 1) return -Math.min(2.8, (1 - d) * 10) + n * 0.4 - 0.05;
  let h = 0.22 + (d - 1) * 4 + n * 0.8;
  // The wooded hill rising behind the far shore (the photo's).
  const back = Math.max(0, Math.min(1, (-z - 50) / 28));
  h += back * back * (3 - 2 * back) * (13 + n * 6);
  // The player's bank: a low flat lip.
  if (z > -1 && Math.abs(x) < 9) h = Math.min(h, 0.32 + n * 0.15 + Math.max(0, z - 2) * 0.25);
  return h;
}

/** The bank's height where the player stands. */
export const bankHeight = () => groundHeight(PLAYER.x, PLAYER.z);

// ---------- The reference camera and the mapping (engine <-> world) ----------

/**
 * The close-up's camera on the owner's phone (427 × ~900 CSS px): the engine's water box is its
 * screen. Built once; the close view uses the same pose, its field of view widened only to fit.
 */
export const REF = { aspect: 0.47, fov: 72, pitch: -27 };
/**
 * The box on the water: its rows from D_FAR metres out (row y0) to D_NEAR (row y1), spaced so each
 * row is the same share further than the last (as a painting's perspective spaces them, though
 * less steeply), its columns across the close-up's view at that distance.
 */
const D_NEAR = 1.6;
const D_FAR = 40;
/** Half the box's width at a distance, per metre: the close-up's view across, less a margin. */
const HALF = 0.3;

export function closePose() {
  const y = bankHeight() + EYE;
  const pos = new THREE.Vector3(PLAYER.x, y, PLAYER.z);
  const pitch = THREE.MathUtils.degToRad(REF.pitch);
  const target = pos.clone().add(new THREE.Vector3(0, Math.sin(pitch), -Math.cos(pitch)).multiplyScalar(10));
  return { pos, target };
}

/** @type {{ x0: number, y0: number, x1: number, y1: number }} */
let box = { x0: 40, y0: 128, x1: 216, y1: 185 };

/**
 * An engine point (scene pixels in the water box) on the 3D water.
 * @param {{ x: number, y: number }} p
 */
export function toWorld(p) {
  const u = (p.x - box.x0) / (box.x1 - box.x0);
  const v = (p.y - box.y0) / (box.y1 - box.y0);
  const d = D_NEAR * Math.pow(D_FAR / D_NEAR, 1 - v);
  return new THREE.Vector3((u * 2 - 1) * d * HALF + PLAYER.x, 0, PLAYER.z - d);
}

/**
 * A point on the 3D water as an engine point, whole pixels; `clamp` keeps it in the box.
 * @param {THREE.Vector3} w
 */
export function toEngine(w, clamp = true) {
  const d = Math.max(0.01, PLAYER.z - w.z);
  const v = 1 - Math.log(d / D_NEAR) / Math.log(D_FAR / D_NEAR);
  const u = ((w.x - PLAYER.x) / (d * HALF) + 1) / 2;
  let x = Math.round(box.x0 + u * (box.x1 - box.x0));
  let y = Math.round(box.y0 + v * (box.y1 - box.y0));
  if (clamp) {
    x = Math.min(Math.max(x, box.x0), box.x1);
    y = Math.min(Math.max(y, box.y0), box.y1);
  }
  return { x, y };
}

/**
 * How far out on the water a world point is, as a share of the box's rows: 0 at the far row, 1 at
 * the near row, clamped (the rows' own spacing, so 0.5 is the box's middle row).
 * @param {THREE.Vector3} w
 */
export function nearShare(w) {
  const d = Math.max(0.01, PLAYER.z - w.z);
  const v = 1 - Math.log(d / D_NEAR) / Math.log(D_FAR / D_NEAR);
  return Math.min(1, Math.max(0, v));
}

/** The engine box's outline on the water, for a debug overlay. */
export function boxOutline() {
  const pts = [];
  const { x0, y0, x1, y1 } = box;
  for (let i = 0; i <= 16; i++) pts.push(toWorld({ x: x0 + ((x1 - x0) * i) / 16, y: y0 }));
  for (let i = 0; i <= 16; i++) pts.push(toWorld({ x: x1, y: y0 + ((y1 - y0) * i) / 16 }));
  for (let i = 0; i <= 16; i++) pts.push(toWorld({ x: x1 - ((x1 - x0) * i) / 16, y: y1 }));
  for (let i = 0; i <= 16; i++) pts.push(toWorld({ x: x0, y: y1 - ((y1 - y0) * i) / 16 }));
  return pts;
}

// ---------- Textures, drawn as pixels ----------

const hex = (h) => new THREE.Color(h);

function pixelTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** A clump of reeds and cattails on a transparent card (the pond's reed bed, autumn). */
function reedTexture(rng, near) {
  const W = near ? 48 : 32;
  const H = near ? 96 : 40;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const blades = near
    ? [P.reedLeafShadow, P.reedLeafDark, P.reedLeaf, P.reedLeafLight, P.reedLeafYellow, P.reedTan]
    : [P.reedBrown, P.reedTan, P.reedDry, P.reedGreen, P.reedGreenLight, P.reedBrown];
  const count = near ? 26 : 34;
  for (let i = 0; i < count; i++) {
    const x0 = Math.floor(2 + rng.next() * (W - 4));
    const top = Math.floor(rng.next() * H * 0.45);
    const lean = (rng.next() - 0.5) * (near ? 14 : 6);
    g.fillStyle = blades[Math.floor(rng.next() * blades.length)];
    for (let y = H - 1; y >= top; y--) {
      const t = (H - 1 - y) / (H - 1 - top);
      g.fillRect(Math.round(x0 + lean * t * t), y, 1, 1);
    }
    // A cattail's head now and then, or a reed's plume.
    if (rng.next() < (near ? 0.25 : 0.35)) {
      const hx = Math.round(x0 + lean);
      g.fillStyle = near ? P.reedPlume : P.cattail;
      g.fillRect(hx - (near ? 1 : 0), top, near ? 2 : 1, near ? 6 : 3);
    }
  }
  return pixelTexture(c);
}

/** Birch bark: white with black marks. */
function birchTexture(rng) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = P.barkWhite;
  g.fillRect(0, 0, 8, 64);
  g.fillStyle = P.barkLight;
  g.fillRect(5, 0, 3, 64);
  for (let i = 0; i < 22; i++) {
    g.fillStyle = rng.next() < 0.6 ? P.barkBlack : P.barkDark;
    g.fillRect(Math.floor(rng.next() * 7), Math.floor(rng.next() * 64), 1 + Math.floor(rng.next() * 3), 1);
  }
  g.fillStyle = P.moss;
  g.fillRect(0, 56, 8, 8);
  return pixelTexture(c);
}

/** A leaf as a 4×4 card. */
function leafTexture(colours) {
  const c = document.createElement('canvas');
  c.width = 4 * colours.length;
  c.height = 4;
  const g = c.getContext('2d');
  colours.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(i * 4 + 1, 0, 2, 4);
    g.fillRect(i * 4, 1, 4, 2);
  });
  return pixelTexture(c);
}

// ---------- The scene ----------

/**
 * Builds the still water into `scene`. Returns what the rest needs: the water mesh and
 * its material (time, reflection), the reeds that sway, the player figure, the lights and the
 * sky (which weather.js sets).
 * @param {THREE.Scene} scene
 * @param {{ next: () => number }} rng  The scenery stream.
 * @param {{ x0: number, y0: number, x1: number, y1: number }} water  The engine's box here.
 * @param {{ palette?: Record<string, string>, summer?: boolean }} [opts]  The season's palette.
 */
export function buildWorld(scene, rng, water, opts = {}) {
  box = water;
  noise = makeNoise(rng);
  P = opts.palette ?? POND;
  const summer = !!opts.summer;

  // The light: the sky's, and the sun's (weather.js moves it and sets how strong each is).
  const hemi = new THREE.HemisphereLight(hex(P.skyLow), hex(P.moss), 2.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(hex('#fff4e0'), 1.1);
  sun.position.set(-30, 40, 20);
  scene.add(sun);

  // The sky: a dome banded in the pond's three greys, the photo's overcast.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(450, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: hex(P.skyTop) },
        mid: { value: hex(P.sky) },
        low: { value: hex(P.skyLow) },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top, mid, low; varying vec3 vDir;
        void main(){ float h = vDir.y; vec3 c = h > 0.32 ? top : h > 0.12 ? mid : low; gl_FragColor = vec4(c,1.0); }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // The ground: one sheet, flat-shaded, each face coloured by what it is (bed, lip, bank, hill).
  const geo = new THREE.PlaneGeometry(240, 200, 200, 170).toNonIndexed();
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -40);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
  const colours = new Float32Array(pos.count * 3);
  // Each set runs dark to light; a face takes its place in the set from a broad noise (patches
  // of moss, grass and dead bracken), nudged a step by a little per-face jitter.
  const bed = ['#2a2c28', P.reflectLog, P.logDark, P.reflectDark];
  const lip = [P.logDark, P.cattail, P.reedBrown, P.moss];
  const bank = [P.pineDark, P.moss, P.forest, P.olive, P.reedBrown];
  const hill = [P.pineDark, P.pine, P.forest, P.moss];
  for (let f = 0; f < pos.count; f += 3) {
    const cx = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3;
    const cz = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const set = cy < -0.05 ? bed : cy < 0.6 && pondDistance(cx, cz) < 1.03 ? lip : cz < -52 ? hill : bank;
    const n = noise(cx * 0.07 + 40, cz * 0.07 + 40) * 0.8 + noise(cx * 0.3, cz * 0.3) * 0.35 + (rng.next() - 0.5) * 0.18;
    const col = hex(set[Math.max(0, Math.min(set.length - 1, Math.floor((n - 0.15) * set.length)))]);
    for (let k = 0; k < 3; k++) col.toArray(colours, (f + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, weathered(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
  scene.add(ground);

  // Trees: pines and autumn broadleaves on the hill and the side banks, none near the player.
  const pines = [];
  const broad = [];
  for (let i = 0; i < 900 && pines.length + broad.length < 260; i++) {
    const x = (rng.next() - 0.5) * 200;
    const z = -110 + rng.next() * 112;
    const d = pondDistance(x, z);
    if (d < 1.22) continue;
    if (z > -8) continue;
    const h = groundHeight(x, z);
    (rng.next() < (z < -55 ? 0.45 : 0.2) ? pines : broad).push({ x, z, y: h, s: 0.7 + rng.next() * 0.7 });
  }
  const pineGeo = mergeGeometries([new THREE.ConeGeometry(2.2, 6, 6).translate(0, 5, 0), new THREE.ConeGeometry(1.7, 5, 6).translate(0, 8, 0), new THREE.ConeGeometry(1.1, 3.5, 6).translate(0, 10.5, 0)]);
  const pineMesh = new THREE.InstancedMesh(pineGeo, weathered(new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide })), pines.length);
  const crownGeo = new THREE.IcosahedronGeometry(2.3, 0).translate(0, 5.6, 0);
  const crownMesh = new THREE.InstancedMesh(crownGeo, weathered(new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide }), 0.012), broad.length);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 6, 5).translate(0, 3, 0);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ flatShading: true }), broad.length + pines.length);
  const m = new THREE.Matrix4();
  const autumn = [P.gold, P.ochre, P.olive, P.bush, P.bushLight, P.rust, P.forest];
  pines.forEach((t, i) => {
    m.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.next() * 6), new THREE.Vector3(t.s, t.s * (0.9 + rng.next() * 0.5), t.s));
    pineMesh.setMatrixAt(i, m);
    pineMesh.setColorAt(i, hex(rng.next() < 0.5 ? P.pineDark : P.pine));
    trunkMesh.setMatrixAt(i, m);
    trunkMesh.setColorAt(i, hex(P.barkDark));
  });
  broad.forEach((t, i) => {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.next() * 6);
    m.compose(new THREE.Vector3(t.x, t.y, t.z), q, new THREE.Vector3(t.s * (0.8 + rng.next() * 0.5), t.s * (0.8 + rng.next() * 0.6), t.s * (0.8 + rng.next() * 0.5)));
    crownMesh.setMatrixAt(i, m);
    crownMesh.setColorAt(i, hex(autumn[Math.floor(rng.next() * autumn.length)]));
    trunkMesh.setMatrixAt(pines.length + i, m);
    // A birch here and there, white in the woods as in the photo.
    trunkMesh.setColorAt(pines.length + i, hex(rng.next() < 0.3 ? P.hillBirch : P.barkDark));
  });
  scene.add(pineMesh, crownMesh, trunkMesh);

  // The reed bed: crossed cards along the shore, thickest across the far side, as in the photo.
  const reedCard = (w, h) => {
    const a = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.15, 0);
    const b = a.clone().rotateY(Math.PI / 2);
    return mergeGeometries([a, b]);
  };
  const reedMat = weathered(new THREE.MeshLambertMaterial({ map: reedTexture(rng, false), alphaTest: 0.5, side: THREE.DoubleSide }), 0.16);
  const spots = [];
  for (let i = 0; i < 4000 && spots.length < 520; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = 0.9 + rng.next() * 0.14;
    const x = POND_SHAPE.cx + Math.cos(a) * POND_SHAPE.rx * d;
    const z = POND_SHAPE.cz + Math.sin(a) * POND_SHAPE.rz * d;
    // Thick on the far side, thin on the sides, none in front of the player but the corners.
    const far = z < POND_SHAPE.cz + 4;
    if (!far && rng.next() < 0.75) continue;
    if (z > -10 && Math.abs(x) < 14) continue;
    spots.push({ x, z });
  }
  const reeds = new THREE.InstancedMesh(reedCard(3.2, 2.6), reedMat, spots.length);
  spots.forEach((s, i) => {
    const sc = 0.8 + rng.next() * 0.6;
    m.compose(new THREE.Vector3(s.x, Math.max(-0.2, groundHeight(s.x, s.z) * 0.3), s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.next() * 3), new THREE.Vector3(sc, sc * (0.9 + rng.next() * 0.4), sc));
    reeds.setMatrixAt(i, m);
  });
  scene.add(reeds);

  // The common reeds in the near corners (the owner's sketch), tall, in front of everything.
  const nearMat = weathered(new THREE.MeshLambertMaterial({ map: reedTexture(rng, true), alphaTest: 0.5, side: THREE.DoubleSide }), 0.12);
  const near = new THREE.Group();
  for (const [x, z, s] of [[-3.8, -0.4, 1], [-3.2, -1.5, 0.8], [4.0, -0.7, 1.05], [3.4, -2.0, 0.75], [-4.8, 0.5, 1.1], [5.0, 0.3, 1]]) {
    const r = new THREE.Mesh(reedCard(1.6, 3.4), nearMat);
    r.position.set(x, -0.1, z);
    r.scale.setScalar(s * 0.8);
    r.rotation.y = rng.next() * 3;
    near.add(r);
  }
  scene.add(near);

  // Tufts of grass and dead stems on the player's bank.
  const tuftMat = weathered(new THREE.MeshLambertMaterial({ map: reedTexture(rng, false), alphaTest: 0.5, side: THREE.DoubleSide }), 0.25);
  const tufts = new THREE.InstancedMesh(reedCard(1.1, 0.7), tuftMat, 90);
  for (let i = 0; i < 90; i++) {
    let x, z;
    do {
      x = (rng.next() - 0.5) * 26;
      z = -2 + rng.next() * 14;
    } while (pondDistance(x, z) < 1.03 || Math.hypot(x - PLAYER.x, z - PLAYER.z) < 1.2);
    const sc = 0.6 + rng.next() * 0.8;
    m.compose(new THREE.Vector3(x, groundHeight(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.next() * 3), new THREE.Vector3(sc, sc, sc));
    tufts.setMatrixAt(i, m);
  }
  scene.add(tufts);

  // The birch leaning in on the left, as in the photo, standing in the water.
  const birch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 14, 6, 1).translate(0, 7, 0), new THREE.MeshLambertMaterial({ map: birchTexture(rng), flatShading: true }));
  birch.position.set(-6.5, -0.4, -6);
  birch.rotation.z = -0.2;
  birch.rotation.x = -0.08;
  scene.add(birch);
  // Its thin crown of autumn leaves.
  const birchLeaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 9);
  for (let i = 0; i < 9; i++) {
    const t = 0.55 + rng.next() * 0.45;
    m.compose(new THREE.Vector3(-6.5 + 14 * t * 0.2 + (rng.next() - 0.5) * 3, 14 * t * 0.98 + (rng.next() - 0.5) * 2, -6 - 1 + rng.next() * 2), new THREE.Quaternion(), new THREE.Vector3(1, 0.7, 1).multiplyScalar(0.6 + rng.next() * 0.8));
    birchLeaves.setMatrixAt(i, m);
    birchLeaves.setColorAt(i, hex([P.leafGold, P.leafOrange, P.ochre][i % 3]));
  }
  scene.add(birchLeaves);

  // The fallen log and the tangle of sticks in the water (the photo's), half sunk.
  const logMat = new THREE.MeshLambertMaterial({ color: hex(P.log), flatShading: true });
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 9, 6), logMat);
  log.position.set(-3.5, 0.02, -9.5);
  log.rotation.set(0.05, 0.4, Math.PI / 2 - 0.04);
  scene.add(log);
  const stickMat = new THREE.MeshLambertMaterial({ color: hex(P.twig), flatShading: true });
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.5 + rng.next() * 2, 4), stickMat);
    s.position.set(5 + (rng.next() - 0.5) * 3, 0.15, -12 + (rng.next() - 0.5) * 3);
    s.rotation.set(rng.next() * 3, rng.next() * 3, rng.next() * 3);
    scene.add(s);
  }

  // Floating leaves: small cards on the water, autumn's colours.
  const leafTex = leafTexture([P.leafOrange, P.leafGold, P.leafBrown, P.leafPale]);
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2);
  const leaves = [];
  // Summer has few (the 2D summer painting's `floating`: 24 to autumn's many), green.
  for (let i = 0; i < (summer ? 40 : 140); i++) {
    const x = (rng.next() - 0.5) * 40;
    const z = -2 - rng.next() * 40;
    if (pondDistance(x, z) > 0.93 || z > -4) continue;
    const tex = leafTex.clone();
    tex.repeat.set(0.25, 1);
    tex.offset.set(Math.floor(rng.next() * 4) / 4, 0);
    const leaf = new THREE.Mesh(leafGeo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }));
    leaf.position.set(x, 0.015, z);
    leaf.rotation.y = rng.next() * 6;
    const s = 0.6 + rng.next() * 0.8;
    leaf.scale.set(s, 1, s);
    leaf.userData.phase = rng.next() * 6;
    leaves.push(leaf);
    scene.add(leaf);
  }

  // The beech spray hanging in from the top right (the photo's), close to the eye.
  const sprayTex = leafTexture([P.leafGold, P.leafGreen, P.leafLime, P.ochre, P.leafShade]);
  const spray = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    const tex = sprayTex.clone();
    tex.repeat.set(0.2, 1);
    tex.offset.set(Math.floor(rng.next() * 5) / 5, 0);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.34), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    const t = rng.next();
    leaf.position.set(3.4 - t * 2.4 + (rng.next() - 0.5) * 0.5, 3.9 - t * 1.3 + (rng.next() - 0.5) * 0.6 + Math.sin(t * 5) * 0.2, -1.2 - rng.next() * 1.2);
    leaf.rotation.set((rng.next() - 0.5) * 1.5, rng.next() * 3, (rng.next() - 0.5) * 1.5);
    spray.add(leaf);
  }
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 3.2, 4), stickMat);
  twig.position.set(2.2, 3.4, -1.8);
  twig.rotation.z = 1.15;
  spray.add(twig);
  scene.add(spray);

  // The player: a hooded figure on the bank, seen from the middle and wide views.
  const player = new THREE.Group();
  const cloak = new THREE.MeshLambertMaterial({ color: hex('#5a4a3a'), flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 6).translate(0, 0.68, 0), cloak);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0).translate(0, 1.55, 0), new THREE.MeshLambertMaterial({ color: hex('#6b5638'), flatShading: true }));
  player.add(body, head);
  player.position.set(PLAYER.x, bankHeight(), PLAYER.z);
  scene.add(player);

  // The water: a sheet over the whole pond (its edges go under the banks).
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: ENV.time,
      wind: ENV.wind,
      windDir: ENV.windDir,
      cloudOff: ENV.cloudOff,
      cloudCover: ENV.cloudCover,
      sunDir: ENV.sunDir,
      glitter: ENV.glitter,
      reflection: { value: null },
      mirrorVP: { value: new THREE.Matrix4() },
      deep: { value: hex(P.waterDeep) },
      dark: { value: hex(P.waterDark) },
      mid: { value: hex(P.waterMid) },
      light: { value: hex(P.waterLight) },
      sheen: { value: hex(P.waterSheen) },
      skyc: { value: hex(P.waterSky) },
      glint: { value: hex(P.glint) },
    },
    vertexShader: `varying vec3 vWorld;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time, wind, glitter; uniform vec2 windDir; uniform vec3 sunDir; uniform sampler2D reflection; uniform mat4 mirrorVP;
      uniform vec3 deep, dark, mid, light, sheen, skyc, glint; varying vec3 vWorld;
      ${CLOUD_GLSL}
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        float graze = 1.0 - clamp(toCam.y / dist, 0.0, 1.0);
        float fres = pow(graze, 3.0);
        // Ripples in the wind's frame: crests across it, moving with it, shorter and busier the
        // stronger it blows (the summer photo's ruffled surface); long slow bands in a calm.
        vec2 q = vec2(dot(vWorld.xz, windDir), dot(vWorld.xz, vec2(-windDir.y, windDir.x)));
        float k = 1.0 + wind * 1.4;
        float r = sin(q.x * 1.9 * k - time * (0.8 + wind * 2.2) + sin(q.y * 0.9 + time * 0.7) * 1.6) * sin(q.y * 1.3 * k + sin(q.x * 0.5) * 2.0 - time * 0.6);
        float r2 = sin(q.x * 0.6 - q.y * 1.3 + time * 0.5);
        // The wind's gusts: patches of rougher water moving over the pond.
        float gust = smoothstep(0.35, 0.8, cNoise(q * 0.12 - vec2(time * 0.35 * (0.3 + wind), 0.0)));
        float rough = wind * (0.55 + 0.6 * gust);
        // The mirror: what the far shore and the sky look like in the water, broken up by the wind.
        vec4 m = mirrorVP * vec4(vWorld, 1.0);
        vec2 uv = m.xy / m.w * 0.5 + 0.5;
        uv.x += r * 0.004 * (0.4 + rough * 1.5);
        uv.y += r2 * 0.003 * (0.5 + rough);
        vec3 refl = texture2D(reflection, uv).rgb;
        // Toned down, as the 2D painting does, so what's in the water reads.
        vec3 body = mix(deep, mid, smoothstep(0.55, 0.98, graze));
        vec3 c = mix(body, refl * 0.75 + dark * 0.25, 0.12 + 0.6 * fres);
        float shade = cloudShade(vWorld.xz);
        c *= mix(1.0, shade, 0.6);
        float crest = 0.93 - 0.07 * rough + 0.06 * (1.0 - smoothstep(4.0, 12.0, dist));
        if (r > crest) c = mix(c, graze > 0.9 ? skyc : sheen, 0.8);
        else if (r < -0.9 + 0.08 * rough) c = mix(c, deep, 0.6);
        // The sun's glitter: single pixels flickering on the ripples' crests, out on the further
        // water toward the sun's bearing, in the sun only (a painter's glitter path rather than
        // the true reflection, which at noon falls at the player's feet).
        vec2 look = normalize(-toCam.xz);
        vec2 sunFlat = normalize(sunDir.xz + vec2(1e-4));
        float toward = smoothstep(0.86, 0.985, dot(look, sunFlat));
        float sparkle = h(gl_FragCoord.xy + floor(time * 4.0) * 7.13);
        float chance = glitter * glitter * toward * smoothstep(0.75, 0.95, graze) * step(0.45, r) * 0.12;
        if (shade > 0.9 && sparkle > 1.0 - chance) c = glint;
        float g = h(gl_FragCoord.xy * 0.37 + floor(time * 1.5));
        if (g > 0.9992) c = glint;
        // Clear near the bank (the fish show), a mirror far off.
        float a = mix(0.62, 0.97, smoothstep(0.35, 0.97, graze));
        gl_FragColor = vec4(c, a);
      }`,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(POND_SHAPE.rx * 2 + 6, POND_SHAPE.rz * 2 + 6).rotateX(-Math.PI / 2), waterMat);
  waterMesh.position.set(POND_SHAPE.cx, 0, POND_SHAPE.cz);
  waterMesh.renderOrder = 5;
  scene.add(waterMesh);

  return { water: waterMesh, waterMat, reeds, near, spray, leaves, player, sky, ground, hemi, sun };
}
