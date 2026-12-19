// The weather at the still water, shown from the engine's state (state.weather: clouds, wind,
// precipitation, from content/weather/<season>.json; state.wind: where it blows from; state.time:
// the sun). Every cast moves the engine's weather on (stepWeather); this follows it, easing from
// one to the next.
//
//   the sun     high and warm at noon in summer, its height from the engine's hour and the day's
//               sunrise and sunset (clock), dimmed by cloud; it glitters on the water
//   clouds      pixel clouds in the sky (seen from the wider views, and in the water's mirror in
//               the close-up), as many as the cloud level says, drifting with the wind; their
//               shadows drift over the ground and the water (world.js ENV); overcast greys the sky
//   wind        the water's ripples, the reeds' and the grass's sway, and the clouds' drift
//   rain        streaks falling past the eye, slanted by the wind, and rings on the water
//   life        on a fine, calm summer day: dragonflies hawking over the water and a cloud of
//               midges by the near reeds
//
// Cosmetic only, from the scenery stream (D4): the weather itself is the engine's.

import * as THREE from 'three';
import { clock } from '../../src/engine/time.js';
import { windFrom } from '../../src/engine/wind.js';
import { ENV, pondDistance } from './world.js';

/** The wind's levels (content/rules/weather-scales.json: none to extreme) as the scene's strength. */
const WIND = [0.12, 0.45, 0.8, 1.15, 1.5, 1.8];
/** How many clouds a cloud level brings (clear, a few, scattered, mostly cloudy, overcast, black). */
const CLOUDS = [0, 5, 10, 16, 22, 26];
/** How much of the ground their shadows cover; overcast and black are all shade, no patches. */
const COVER = [0, 0.14, 0.3, 0.5, 0, 0];
/** Rain streaks for each precipitation level (none, moist air, light, constant, intense, extreme). */
const STREAKS = [0, 0, 160, 320, 520, 700];
/** Rain rings a second on the water near the eye, per precipitation level. */
const RINGS = [0, 0.5, 14, 36, 70, 110];
/** The highest the summer sun stands at noon here, in degrees (a Baltic summer). */
const NOON_HIGH = 58;

/** A cloud drawn as pixels: a few lumps, lit on top, grey underneath. */
function cloudTexture(rng, P, grey) {
  const W = 48;
  const H = 18;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const lumps = [];
  for (let i = 0; i < 6; i++) lumps.push({ x: 8 + rng.next() * (W - 16), y: 7 + rng.next() * 5, r: 3.5 + rng.next() * 5 });
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let best = 9;
      let top = 0;
      for (const l of lumps) {
        const d = Math.hypot((x - l.x) / l.r, ((y - l.y) / l.r) * 1.25);
        if (d < best) {
          best = d;
          top = (l.y - y) / l.r;
        }
      }
      if (best > 1 || y > H - 3) continue;
      g.fillStyle = grey ? (top > 0.3 ? P.cloudDark : P.rainCloud) : top > 0.15 ? P.cloud : top > -0.45 ? P.cloudShade : P.cloudDark;
      g.fillRect(x, y, 1, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/**
 * @param {THREE.Scene} scene
 * @param {{ next: () => number }} rng  The scenery stream.
 * @param {any} world  buildWorld's result.
 * @param {Record<string, string>} P  The season's palette.
 * @param {{ light: any }} fish  The fish's shared light uniforms.
 */
export function createWeather(scene, rng, world, P, fish) {
  const hex = (h) => new THREE.Color(h);
  const now = { wind: 0, clouds: 0, rain: 0, cover: 0 };

  // ---------- Clouds ----------
  const whiteTex = [0, 1, 2].map(() => cloudTexture(rng, P, false));
  const greyTex = [0, 1].map(() => cloudTexture(rng, P, true));
  const clouds = [];
  for (let i = 0; i < CLOUDS[CLOUDS.length - 1]; i++) {
    const mat = new THREE.SpriteMaterial({ map: whiteTex[i % 3], alphaTest: 0.5, depthWrite: false, fog: false });
    const s = new THREE.Sprite(mat);
    const a = rng.next() * Math.PI * 2;
    const r = 120 + rng.next() * 230;
    s.position.set(Math.cos(a) * r, 55 + rng.next() * 45, -40 + Math.sin(a) * r);
    const w = 50 + rng.next() * 70;
    s.scale.set(w, w * 0.375, 1);
    s.renderOrder = -9;
    s.userData.grey = i % 2;
    scene.add(s);
    clouds.push(s);
  }
  // The sun: a small pixel disc, high in the sky (and in the water's mirror).
  const sunTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 9;
    const g = c.getContext('2d');
    g.fillStyle = P.sun ?? '#fff6d8';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.hypot(x - 4, y - 4) < 4.4) g.fillRect(x, y, 1, 1);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  })();
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, alphaTest: 0.5, depthWrite: false, fog: false }));
  sunDisc.scale.set(22, 22, 1);
  sunDisc.renderOrder = -9.5;
  scene.add(sunDisc);

  // ---------- Rain ----------
  const MAXS = STREAKS[STREAKS.length - 1];
  const rainPos = new Float32Array(MAXS * 6);
  const drops = Array.from({ length: MAXS }, () => ({ x: 0, y: -1, z: 0 }));
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: hex(P.rain ?? '#b9c3d6'), transparent: true, opacity: 0.9, depthWrite: false }));
  rain.frustumCulled = false;
  rain.renderOrder = 8;
  scene.add(rain);

  // Rings where the drops land: one instanced mesh, each ring's birth and size its own.
  const MAXR = 160;
  const ringGeo = new THREE.InstancedBufferGeometry().copy(new THREE.RingGeometry(0.62, 1, 14).rotateX(-Math.PI / 2));
  const born = new THREE.InstancedBufferAttribute(new Float32Array(MAXR).fill(-99), 1);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 3), 3);
  ringGeo.setAttribute('born', born);
  ringGeo.setAttribute('at', at);
  ringGeo.instanceCount = MAXR;
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: ENV.time, colour: { value: hex(P.waterPale) } },
    vertexShader: `attribute float born; attribute vec3 at; uniform float time; varying float vK;
      void main(){ float k = (time - born) / 0.7; vK = k; vec3 p = position * (0.05 + k * at.z) + vec3(at.x, 0.03, at.y);
        gl_Position = (k < 0.0 || k > 1.0) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 colour; varying float vK; void main(){ if (vK > 0.75) discard; gl_FragColor = vec4(colour, 1.0); }`,
  });
  const rainRings = new THREE.Mesh(ringGeo, ringMat);
  rainRings.frustumCulled = false;
  rainRings.renderOrder = 6;
  scene.add(rainRings);
  let nextRing = 0;
  let ringIndex = 0;

  // ---------- Life: dragonflies and midges ----------
  const flyGeo = (() => {
    const body = new THREE.BoxGeometry(0.2, 0.025, 0.025).toNonIndexed();
    const wings = new THREE.PlaneGeometry(0.06, 0.28).rotateX(-Math.PI / 2).toNonIndexed();
    const w1 = wings.clone().translate(0.04, 0.012, 0);
    const w2 = wings.clone().translate(-0.0, 0.012, 0);
    const parts = [body, w1, w2];
    const colours = [];
    parts.forEach((g, i) => {
      for (let k = 0; k < g.attributes.position.count; k++) hex(i === 0 ? P.dragonfly ?? '#2f7fa8' : P.wing ?? '#dfe9ee').toArray(colours, colours.length);
    });
    const merged = new THREE.BufferGeometry();
    const pos = [];
    for (const g of parts) pos.push(...g.attributes.position.array);
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    merged.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    return merged;
  })();
  const flyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const flies = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(flyGeo, flyMat);
    m.scale.setScalar(1.6);
    const f = { mesh: m, pos: new THREE.Vector3((rng.next() - 0.5) * 6, 0.8, -3 - rng.next() * 6), goal: new THREE.Vector3(), wait: 0, heading: 0 };
    f.goal.copy(f.pos);
    scene.add(m);
    flies.push(f);
  }
  const MIDGES = 40;
  const midgePos = new Float32Array(MIDGES * 3);
  const midgeGeo = new THREE.BufferGeometry();
  midgeGeo.setAttribute('position', new THREE.BufferAttribute(midgePos, 3));
  const midges = new THREE.Points(midgeGeo, new THREE.PointsMaterial({ color: hex('#1e211d'), size: 1, sizeAttenuation: false }));
  midges.frustumCulled = false;
  scene.add(midges);
  const swarm = new THREE.Vector3(2.6, 1.3, -1.6);
  const midgeSeeds = Array.from({ length: MIDGES }, () => [rng.next() * 6, rng.next() * 6, rng.next() * 6, 0.3 + rng.next() * 0.5]);

  const sky = world.sky.material.uniforms;
  const skyColours = { top: hex(P.skyTop), mid: hex(P.sky), low: hex(P.skyLow) };
  const grey = { top: hex(P.cloudDark ?? '#a9b4c6'), mid: hex(P.cloudShade ?? '#d3dae6'), low: hex(P.cloudShade ?? '#d3dae6'), dark: hex(P.rainCloud ?? '#7d8796') };
  const tmp = new THREE.Vector3();
  const windTo = new THREE.Vector2(1, 0);

  /**
   * @param {number} dt  Seconds.
   * @param {number} secs  Seconds.
   * @param {any} state  The engine's state: weather, wind, time.
   * @param {THREE.Camera} camera
   */
  function update(dt, secs, state, camera) {
    const w = state.weather;
    const ease = Math.min(1, dt * 0.8);
    now.wind += ((WIND[w.wind] ?? 0.4) - now.wind) * ease;
    now.clouds += ((w.clouds ?? 0) - now.clouds) * ease;
    now.rain += ((w.precipitation ?? 0) - now.rain) * ease;
    now.cover += ((COVER[w.clouds] ?? 0) - now.cover) * ease;
    const overcast = Math.max(0, Math.min(1, now.clouds - 3));
    const wet = Math.max(0, Math.min(1, (now.rain - 1) / 2));

    // Where the wind blows to: from the engine's bearing (degrees, blowing from), the scene's
    // north at +z and its east at -x (the player faces south, into the sun). A variable wind
    // keeps a westerly.
    const from = windFrom(state.wind) ?? 270;
    const toRad = THREE.MathUtils.degToRad(from + 180);
    windTo.set(-Math.sin(toRad), Math.cos(toRad));
    ENV.windDir.value.copy(windTo);
    ENV.wind.value = now.wind;

    // The sun: its height from the hour, between the day's sunrise and sunset.
    const c = clock(state.time);
    const hour = c.hour + c.minute / 60;
    const day = Math.max(0, Math.min(1, (hour - c.sun.rise) / Math.max(1, c.sun.set - c.sun.rise)));
    const elev = THREE.MathUtils.degToRad(Math.max(4, NOON_HIGH * Math.sin(Math.PI * day)));
    // South (-z) at noon, east (-x) in the morning, west (+x) in the evening.
    const az = (hour - 12) * 0.26;
    const sunDir = tmp.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
    ENV.sunDir.value.copy(sunDir);
    world.sun.position.copy(sunDir).multiplyScalar(60);
    sunDisc.position.copy(camera.position).addScaledVector(sunDir, 380);
    sunDisc.visible = overcast < 0.5;
    // Bright and warm under a clear sky, flat and grey under cloud and in the rain.
    const sunK = Math.max(0.15, 1 - overcast * 0.8 - wet * 0.2 - now.clouds * 0.05);
    world.sun.intensity = 1.9 * sunK;
    world.sun.color.setRGB(1, 0.95, 0.82);
    world.hemi.intensity = 1.45 + overcast * 0.7;
    ENV.cloudCover.value = now.cover;
    ENV.cloudOff.value.addScaledVector(windTo, -dt * (0.4 + now.wind * 2.5));
    ENV.glitter.value = Math.max(0, 1 - overcast - now.clouds * 0.12 - wet);
    fish.light.sunDir.value.copy(sunDir);
    fish.light.sunCol.value.setRGB(0.75 * sunK, 0.72 * sunK, 0.6 * sunK);
    fish.light.ambient.value.setRGB(0.5 + overcast * 0.15, 0.53 + overcast * 0.15, 0.58 + overcast * 0.12);

    // The sky greys over as the cloud thickens.
    const g = Math.max(overcast, wet * 0.8);
    sky.top.value.copy(skyColours.top).lerp(g > 0.9 && now.clouds > 4.5 ? grey.dark : grey.top, g);
    sky.mid.value.copy(skyColours.mid).lerp(grey.mid, g);
    sky.low.value.copy(skyColours.low).lerp(grey.low, g);

    // The clouds: as many as the level, drifting with the wind, wrapping round.
    const shown = Math.round(CLOUDS[Math.round(now.clouds)] ?? 0);
    clouds.forEach((s, i) => {
      s.visible = i < shown;
      s.material.map = (now.rain > 1.5 || now.clouds > 3.5) && s.userData.grey ? greyTex[i % 2] : whiteTex[i % 3];
      s.position.x += windTo.x * dt * (0.6 + now.wind * 3);
      s.position.z += windTo.y * dt * (0.6 + now.wind * 3);
      const dx = s.position.x;
      const dz = s.position.z + 40;
      if (Math.hypot(dx, dz) > 360) {
        s.position.x = -dx * 0.95;
        s.position.z = -dz * 0.95 - 40;
      }
    });

    // Rain: streaks round the eye, falling and slanting with the wind.
    const streaks = Math.round(STREAKS[Math.round(now.rain)] ?? 0);
    const fall = 9;
    const slant = now.wind * 2.2;
    for (let i = 0; i < MAXS; i++) {
      const d = drops[i];
      if (i >= streaks) {
        rainPos.fill(0, i * 6, i * 6 + 6);
        d.y = -1;
        continue;
      }
      if (d.y < 0) {
        d.x = camera.position.x + (rng.next() - 0.5) * 22;
        d.z = camera.position.z - 1 - rng.next() * 18;
        d.y = 2 + rng.next() * 12;
      }
      d.y -= fall * dt;
      d.x += windTo.x * slant * dt;
      d.z += windTo.y * slant * dt;
      const len = 0.35;
      rainPos[i * 6] = d.x;
      rainPos[i * 6 + 1] = d.y;
      rainPos[i * 6 + 2] = d.z;
      rainPos[i * 6 + 3] = d.x - windTo.x * slant * (len / fall);
      rainPos[i * 6 + 4] = d.y + len;
      rainPos[i * 6 + 5] = d.z - windTo.y * slant * (len / fall);
    }
    rainGeo.attributes.position.needsUpdate = true;
    rain.visible = streaks > 0;

    // Rings: drops landing on the water in front of the eye.
    const rate = RINGS[Math.round(now.rain)] ?? 0;
    if (rate > 0) {
      nextRing -= dt;
      while (nextRing <= 0) {
        nextRing += 1 / rate;
        const x = camera.position.x + (rng.next() - 0.5) * 16;
        const z = camera.position.z - 1.5 - rng.next() * rng.next() * 26;
        if (pondDistance(x, z) > 0.97) continue;
        born.setX(ringIndex, secs);
        at.setXYZ(ringIndex, x, z, 0.2 + rng.next() * 0.25);
        ringIndex = (ringIndex + 1) % MAXR;
        born.needsUpdate = true;
        at.needsUpdate = true;
      }
    }

    // Dragonflies and midges: only on a fine, calm day.
    const fine = now.clouds < 3.5 && now.rain < 1.5 && now.wind < 1.2;
    flies.forEach((f) => {
      f.mesh.visible = fine;
      if (!fine) return;
      f.wait -= dt;
      const to = f.goal.clone().sub(f.pos);
      const d = to.length();
      if (d < 0.05 && f.wait <= 0) {
        // Hawking: a dart to somewhere new over the near water, then a hover.
        f.goal.set((rng.next() - 0.5) * 7, 0.35 + rng.next() * 1.1, -1.5 - rng.next() * 8);
        if (pondDistance(f.goal.x, f.goal.z) > 0.95) f.goal.z = -6;
        f.wait = 0.4 + rng.next() * 1.6;
      }
      if (d > 0.01) {
        const step = Math.min(d, dt * (d > 0.5 ? 6 : 2.5));
        f.pos.addScaledVector(to.normalize(), step);
        f.heading = Math.atan2(-to.z, to.x);
      }
      f.mesh.position.set(f.pos.x, f.pos.y + Math.sin(secs * 9 + f.goal.x) * 0.02, f.pos.z);
      f.mesh.rotation.set(0, f.heading, 0);
    });
    midges.visible = fine && now.wind < 0.8;
    if (midges.visible) {
      for (let i = 0; i < MIDGES; i++) {
        const [a, b, cc, r] = midgeSeeds[i];
        midgePos[i * 3] = swarm.x + Math.sin(secs * (2 + a) + b) * r;
        midgePos[i * 3 + 1] = swarm.y + Math.sin(secs * (3 + b) + cc) * r * 0.6;
        midgePos[i * 3 + 2] = swarm.z + Math.cos(secs * (2.5 + cc) + a) * r;
      }
      midgeGeo.attributes.position.needsUpdate = true;
    }
  }

  return {
    update,
    /** What a mirror render must leave out: the rain (a streak in the water reads wrong). */
    hideInMirror: [rain, rainRings, midges],
    get level() {
      return { ...now };
    },
  };
}

