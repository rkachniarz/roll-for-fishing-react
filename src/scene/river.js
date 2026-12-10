// @ts-check
// The river mouth's scene (CR-1): the painting from src/scene/river-pixels.js
// in the pond's two layers (Pond in src/scene/pond.js), and moving. The water
// runs in three frames (the riffle's foam and the current's streaks shift,
// the lake's mirror wobbles); rings spread now and then on the lake (often, in
// rain). The sky layer (D169) shows above the land and glitters on the water.

import { Container, Sprite, Texture, TextureStyle } from 'pixi.js';
import { createRings } from './rings.js';
import { textureOf } from './swamp.js';
import { RIVER_HZ, RIVER_SEASONS, RIVER_W, paintRiverLayers, riverIsWater, riverSeason } from './river-pixels.js';

export { riverSeason };

/**
 * The river mouth painted for a season: `back` (the water, the land) goes
 * under the bobber and the line, `front` (the close stones) over them.
 * @param {() => number} rand  Uniform [0, 1), the scenery stream.
 * @param {string} [season]  One of the game's seasons.
 * @returns {import('./pond.js').Pond}
 */
export function paintRiver(rand, season = 'summer') {
  TextureStyle.defaultOptions.scaleMode = 'nearest';
  const P = RIVER_SEASONS[riverSeason(season)].palette;
  const layers = paintRiverLayers(rand, season);
  /** Every texture this painting makes, for `destroy`. @type {Texture[]} */
  const made = [];
  const own = (/** @type {Parameters<typeof textureOf>[0]} */ b) => {
    const t = textureOf(b);
    made.push(t);
    return t;
  };
  const back = new Container();
  const waterFrames = layers.water.map(own);
  const water = new Sprite(waterFrames[0]);
  const ripples = createRings(P.lakeFar);
  // The sky layer's glitter goes here, on the water and under the land (D169).
  const waterLayer = new Container();
  back.addChild(water, ripples.layer, waterLayer, new Sprite(own(layers.land)));
  const front = new Container();
  front.addChild(new Sprite(own(layers.front)));

  /** @type {{ x: number, y: number, born: number, life: number, maxRx: number }[]} */
  let rings = [];
  let nextRing = 0;
  const HZ = RIVER_HZ;

  return {
    back,
    front,
    horizon: HZ,
    skyline: layers.skyline,
    waterLayer,
    isWater: riverIsWater,
    update(now, wind, crop, raining) {
      // The river runs whatever the wind; a little faster in it.
      water.texture = waterFrames[Math.floor(now / (260 / (1 + wind * 0.15))) % 3];
      // A ring now and then where a fish rose, on the lake; rain all over the water.
      if (now >= nextRing) {
        const x = crop + 10 + Math.floor(rand() * (RIVER_W - 2 * crop - 20));
        const y = HZ + 4 + Math.floor(rand() * (raining ? 120 : 36));
        if (riverIsWater(x - 6, y) && riverIsWater(x + 6, y)) rings.push({ x, y, born: now, life: 900, maxRx: y - HZ < 25 ? 4 : 7 });
        nextRing = now + (raining ? 90 + rand() * 120 : 1500 + rand() * 2500);
      }
      rings = rings.filter((r) => now - r.born < r.life);
      ripples.show(rings.map((r) => {
        const age = (now - r.born) / r.life;
        const rx = Math.max(1, Math.round(r.maxRx * age));
        const ry = Math.max(1, Math.round(rx * (r.y - HZ < 25 ? 0.3 : 0.42)));
        return { x: r.x - rx, y: r.y - ry, rx, ry, alpha: age < 0.6 ? 1 : 0.5 };
      }));
    },
    destroy() {
      ripples.destroy();
      back.destroy({ children: true });
      front.destroy({ children: true });
      for (const t of made) t.destroy(true);
    },
  };
}
