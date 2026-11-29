// @ts-check
// The City's sewers (8.20): a placeholder painting in flat shapes until CR-5,
// after the owner's reference (docs/design/sewers/reference-sewers.jpg): a
// brick wall with pillars across the back, an arched outflow on the left
// pouring into the water, a dripping pipe, the lamp over the ladder, a cobbled
// ledge along the wall, and murky brown water filling the lower half, where
// the line goes. The ladder and the Guild's man are hotspots (content/
// locations/sewers.json), drawn over this by the scene. Under a roof: no sky,
// no horizon, and the scene keeps the weather off it (`roofed` in scene.js).
//
// Drawn as Graphics in the painting's 320 columns (the play area is columns
// 32 to 287), whole pixels only (R7.3). Its moving parts, the water's glints,
// the outflow and the drip, are cosmetic, from the scenery stream (D4).

import { Container, Graphics } from 'pixi.js';

/** The painting's width and height: the play area and a strip either side (D93). */
const W = 320;
const H = 256;
/** Where the wall meets the ledge, and the ledge the water. */
export const SEWERS_LEDGE = 124;
export const SEWERS_WATER = 141;
/** The arched outflow's middle and radius, and the gap it pours through in the ledge. */
const ARCH = { x: 72, y: 106, r: 18 };
/** The pipe's mouth, where the drip falls from. */
const PIPE = { x: 112, y: 110 };
/** The lamp, over the ladder (a hotspot at the play area's column 150, 14 wide: the painting's 182). */
const LAMP = { x: 189, y: 10 };
/** The pillars' left edges. */
const PILLARS = [20, 132, 236, 294];

/** The palette: browns, lit by one lamp. */
const P = {
  ceiling: '#140e0a',
  brick: '#7a5f45',
  mortar: '#5a4533',
  pillar: '#8d7255',
  pillarShade: '#6a543f',
  pillarCap: '#9d8263',
  archStone: '#9a7f60',
  archDark: '#1c140e',
  pour: '#6e5932',
  pourLight: '#8f7746',
  pipe: '#5c5248',
  pipeMouth: '#2a241f',
  cobble: '#7e6d58',
  cobbleGap: '#4d4133',
  lip: '#5b4c3b',
  water: ['#5c4829', '#523f24', '#48371f', '#3e2f1b', '#332616', '#2a1f12'],
  glint: '#7d6539',
  drip: '#8f7a4c',
  glow: '#ffd690',
};

/**
 * The sewers painted. `back` is the whole picture, under the bobber; `front`
 * is empty, nothing stands between the player and the water.
 * @param {() => number} rand  Uniform [0, 1), the scenery stream.
 * @returns {import('./pond.js').Pond}
 */
export function paintSewers(rand) {
  const back = new Container();
  const still = new Graphics();
  back.addChild(still);

  // The wall: courses of bricks, each course offset half a brick.
  still.rect(0, 0, W, SEWERS_LEDGE).fill(P.brick);
  for (let y = 12, row = 0; y < SEWERS_LEDGE; y += 7, row++) {
    still.rect(0, y, W, 1).fill(P.mortar);
    for (let x = row % 2 ? 7 : 0; x < W; x += 14) still.rect(x, y, 1, 7).fill(P.mortar);
  }
  // The lamp's glow on the wall, brightest at the top of the ladder.
  for (const [rx, ry, alpha] of [[72, 70, 0.07], [48, 48, 0.08], [26, 26, 0.1]]) still.ellipse(LAMP.x, LAMP.y + 14, rx, ry).fill({ color: P.glow, alpha });
  // The dark overhead, open above the ladder as in the reference.
  still.rect(0, 0, W, 12).fill(P.ceiling);
  still.rect(LAMP.x - 30, 0, 60, 12).fill(P.brick);
  // Pillars, with a shaded side, a cap and a base.
  for (const x of PILLARS) {
    still.rect(x, 12, 14, SEWERS_LEDGE - 12).fill(P.pillar);
    still.rect(x + 11, 12, 3, SEWERS_LEDGE - 12).fill(P.pillarShade);
    still.rect(x - 2, 12, 18, 5).fill(P.pillarCap);
    still.rect(x - 2, SEWERS_LEDGE - 7, 18, 7).fill(P.pillarCap);
  }
  // The lamp: a bracket and a lit glass.
  still.rect(LAMP.x - 1, 0, 2, LAMP.y - 2).fill(P.pipe);
  still.rect(LAMP.x - 3, LAMP.y - 2, 6, 7).fill(P.glow);
  still.rect(LAMP.x - 3, LAMP.y - 2, 6, 1).fill(P.pipe);
  // The arched outflow: a ring of stones, dark inside, running down to the water.
  still.circle(ARCH.x, ARCH.y, ARCH.r + 4).fill(P.archStone);
  still.rect(ARCH.x - ARCH.r - 4, ARCH.y, (ARCH.r + 4) * 2, SEWERS_LEDGE - ARCH.y).fill(P.archStone);
  still.circle(ARCH.x, ARCH.y, ARCH.r).fill(P.archDark);
  still.rect(ARCH.x - ARCH.r, ARCH.y, ARCH.r * 2, SEWERS_LEDGE - ARCH.y).fill(P.archDark);
  // The pipe out of the wall, its mouth turned down.
  still.rect(PIPE.x - 8, PIPE.y - 4, 10, 5).fill(P.pipe);
  still.rect(PIPE.x, PIPE.y - 4, 4, 7).fill(P.pipe);
  still.rect(PIPE.x + 1, PIPE.y + 2, 2, 1).fill(P.pipeMouth);
  // The ledge: cobbles in rows, a darker lip at the water; broken where the outflow pours through.
  const gap = { x0: ARCH.x - ARCH.r, x1: ARCH.x + ARCH.r };
  still.rect(0, SEWERS_LEDGE, W, SEWERS_WATER - SEWERS_LEDGE).fill(P.cobbleGap);
  for (let y = SEWERS_LEDGE + 1, row = 0; y < SEWERS_WATER - 5; y += 5, row++) {
    for (let x = row % 2 ? -4 : 0; x < W; x += 9) still.rect(x, y, 8, 4).fill(P.cobble);
  }
  still.rect(0, SEWERS_WATER - 5, W, 5).fill(P.lip);
  still.rect(gap.x0, SEWERS_LEDGE, gap.x1 - gap.x0, SEWERS_WATER - SEWERS_LEDGE).fill(P.pour);
  // The water: murky bands, darker towards the eye.
  const bands = P.water.length;
  for (let i = 0; i < bands; i++) {
    const y0 = SEWERS_WATER + Math.round((i * (H - SEWERS_WATER)) / bands);
    const y1 = SEWERS_WATER + Math.round(((i + 1) * (H - SEWERS_WATER)) / bands);
    still.rect(0, y0, W, y1 - y0).fill(P.water[i]);
  }
  // The lamp's light lies on the water below the ladder.
  still.rect(LAMP.x - 6, SEWERS_WATER, 12, 50).fill({ color: P.glow, alpha: 0.06 });

  // The moving parts: three frames of glints on the water and of the outflow's pour, and the drip.
  /** @type {Graphics[]} */
  const frames = [];
  const glints = Array.from({ length: 26 }, () => ({
    x: Math.floor(rand() * W),
    y: SEWERS_WATER + 4 + Math.floor(rand() * (H - SEWERS_WATER - 8)),
    w: 6 + Math.floor(rand() * 20),
  }));
  for (let f = 0; f < 3; f++) {
    const g = new Graphics();
    for (const s of glints) g.rect(s.x + f * 2 - 2, s.y, Math.max(2, Math.round(s.w * (s.y - SEWERS_WATER + 40) / (H - SEWERS_WATER + 40))), 1).fill(P.glint);
    // The pour: streaks running down the gap, a step further each frame, and foam where it meets the water.
    for (let x = gap.x0 + 2; x < gap.x1 - 1; x += 4) {
      for (let y = SEWERS_LEDGE + ((x + f * 3) % 6); y < SEWERS_WATER; y += 6) g.rect(x, y, 1, 3).fill(P.pourLight);
    }
    for (let x = gap.x0 - 4 + f; x < gap.x1 + 4; x += 3) g.rect(x, SEWERS_WATER + (x % 2), 2, 1).fill(P.pourLight);
    g.visible = f === 0;
    back.addChild(g);
    frames.push(g);
  }
  const drip = new Graphics();
  back.addChild(drip);
  const front = new Container();
  /** When the drip falls next, and when the one falling now let go. */
  let dripAt = 0;
  let falling = -1;

  return {
    back,
    front,
    update(now) {
      const shown = Math.floor(now / 900) % 3;
      frames.forEach((g, i) => (g.visible = i === shown));
      drip.clear();
      if (falling < 0 && now >= dripAt) falling = now;
      if (falling >= 0) {
        // Falls from the pipe's mouth to the water, quicker as it goes, and is gone.
        const t = (now - falling) / 1000;
        const y = PIPE.y + 3 + Math.round(120 * t * t);
        if (y >= SEWERS_WATER) {
          falling = -1;
          dripAt = now + 900 + rand() * 1600;
        } else drip.rect(PIPE.x + 1, y, 1, 2).fill(P.drip);
      } else if (now - dripAt > -300) drip.rect(PIPE.x + 1, PIPE.y + 3, 1, 1).fill(P.drip);
    },
    destroy() {
      back.destroy({ children: true });
      front.destroy({ children: true });
    },
  };
}
