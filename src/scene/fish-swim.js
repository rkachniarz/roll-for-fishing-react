// @ts-check
// fish-swim's drawing (14.1, D206): under the water side on, as the dive (D128), the fish drawn with its
// swimming art (src/scene/swim.js), the obstacles coming from the right. The obstacles are placeholders
// (D105, CR-21): plain bars, reeds from the bottom and a root from the top, with the gap between them.
// The rules are src/engine/fish-swim.js's; this only draws a run, in the shape every minigame's drawing
// has (D235, src/scene/minigames.js).
//
// Trap: Positions are rounded every frame and sprites never scaled (R7.3, D10); the fish turns to
//   face right by mirroring, as the shoal's fish do, which is not a scaling.

import { Graphics, Sprite, Texture } from 'pixi.js';
import { UNDER_DRIFT, paintWater } from './deep.js';
import { swimSprite } from './swim.js';
import { FISH_SWIM, obstacleX } from '../engine/fish-swim.js';

/** The scene's height (scene.js). */
const SIZE = 256;
/** How many frames a second the fish's tail beats while it kicks, and while it sinks. */
const BEAT_KICK = 16;
const BEAT_SINK = 5;
/** The placeholder colours (CR-21): reeds from the bottom, a root from the top, and their dark edges. */
const REED = '#4f7a3a';
const REED_EDGE = '#2f4d22';
const ROOT = '#5a4230';
const ROOT_EDGE = '#3a2a1e';

/** @type {import('./minigames.js').MinigameDrawing} */
export const fishSwimDrawing = {
  create({ back, play, width, offset, species, rand }) {
    // The sand where the fish loses: the run's bottom. UNDER_DRIFT wider, off the right, for the
    // water to slide into behind the obstacles (not yet: the prototype's drift is still to port).
    const water = Texture.from(paintWater(width, SIZE, SIZE - FISH_SWIM.bottom, rand, false, UNDER_DRIFT));
    const bed = new Sprite(water);
    back.addChild(bed);
    const bars = new Graphics();
    play.addChild(bars);
    /** @type {Texture[]} */
    const frames = species ? swimSprite(species).frames : [];
    /** @type {Sprite | null} */
    const fish = frames.length ? new Sprite(frames[0]) : null;
    if (fish) {
      fish.anchor.set(0.5);
      // Head on the left in the art: mirrored, it swims right, into what comes.
      fish.scale.x = -1;
      play.addChild(fish);
    }
    return {
      /** @param {import('../engine/fish-swim.js').SwimRun & { gaps: number[] }} run @param {number} now  For the tail's beat only. */
      draw(run, now) {
        const s = FISH_SWIM;
        const gaps = run.gaps;
        bars.clear();
        for (let i = 0; i < gaps.length; i++) {
          const x = Math.round(obstacleX(i, run.t));
          if (x > width - offset || x + s.width < -offset) continue;
          const top = Math.round(gaps[i] - s.gap / 2);
          const low = Math.round(gaps[i] + s.gap / 2);
          bars.rect(x, 0, s.width, top).fill(ROOT).rect(x, top - 2, s.width, 2).fill(ROOT_EDGE);
          bars.rect(x, low, s.width, SIZE - low).fill(REED).rect(x, low, s.width, 2).fill(REED_EDGE);
        }
        if (fish) {
          const rate = run.vy < 0 ? BEAT_KICK : BEAT_SINK;
          fish.texture = frames[Math.floor((now / 1000) * rate) % frames.length];
          // The middle is the anchor, but the corner must sit on a whole pixel (R7.3), as in swim.js.
          const tex = fish.texture;
          fish.position.set(Math.round(s.x - tex.width / 2) + tex.width / 2, Math.round(run.y - tex.height / 2) + tex.height / 2);
          // Lost: belly up.
          fish.scale.y = run.over === 'lost' ? -1 : 1;
        }
      },
      destroy() {
        bed.destroy();
        water.destroy(true);
        bars.destroy();
        fish?.destroy();
      },
    };
  },
};
