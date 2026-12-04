// @ts-check
// Minigames on the scene (14.1): each takes the whole scene, over the water and
// any view, while an event's `play:` is under way. The game's rules and its
// physics are src/engine/minigames.js's; this only draws a run.
//
// fish-swim: under the water side on, as the dive (D128), the fish drawn with
// its swimming art (src/scene/swim.js), the obstacles coming from the right.
// The obstacles are placeholders (D105, CR-21): plain bars, reeds from the
// bottom and a root from the top, with the gap between them.
//
// Trap: Positions are rounded every frame and sprites never scaled (R7.3, D10); the fish turns to
//   face right by mirroring, as the shoal's fish do, which is not a scaling.

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { paintWater } from './deep.js';
import { swimSprite } from './swim.js';
import { FISH_SWIM, obstacleX } from '../engine/minigames.js';

/** The scene's height and the play area's width (scene.js). */
const SIZE = 256;
/** How many frames a second the fish's tail beats while it kicks, and while it sinks. */
const BEAT_KICK = 16;
const BEAT_SINK = 5;
/** The placeholder colours (CR-21): reeds from the bottom, a root from the top, and their dark edges. */
const REED = '#4f7a3a';
const REED_EDGE = '#2f4d22';
const ROOT = '#5a4230';
const ROOT_EDGE = '#3a2a1e';

/**
 * @param {Container} parent
 * @param {() => number} rand  Cosmetic only (D4).
 */
export function createMinigames(parent, rand) {
  const root = new Container();
  root.visible = false;
  parent.addChild(root);
  const back = new Container();
  root.addChild(back);
  const play = new Container();
  root.addChild(play);
  const bars = new Graphics();
  play.addChild(bars);
  /** @type {Sprite | null} */
  let fish = null;
  /** @type {Texture[]} */
  let frames = [];
  /** @type {{ game: string, species: string | null } | null} */
  let shown = null;
  let width = SIZE;
  let offset = 0;
  /** @type {Texture | null} */
  let water = null;

  function paint() {
    for (const child of back.removeChildren()) child.destroy();
    water?.destroy(true);
    water = null;
    play.x = offset;
    if (!shown) return;
    // The sand where the fish loses: the run's bottom.
    water = Texture.from(paintWater(width, SIZE, SIZE - FISH_SWIM.bottom, rand));
    back.addChild(new Sprite(water));
  }

  return {
    /**
     * Which game shows, or none.
     * @param {{ game: string, species: string | null } | null} next
     */
    set(next) {
      const same = JSON.stringify(next) === JSON.stringify(shown);
      shown = next;
      root.visible = Boolean(next);
      if (same) return;
      paint();
      fish?.destroy();
      fish = null;
      if (next?.species) {
        frames = swimSprite(next.species).frames;
        fish = new Sprite(frames[0]);
        fish.anchor.set(0.5);
        // Head on the left in the art: mirrored, it swims right, into what comes.
        fish.scale.x = -1;
        play.addChild(fish);
      }
    },
    /** @param {number} w @param {number} o */
    setSize(w, o) {
      width = w;
      offset = o;
      paint();
    },
    /**
     * Draws a run of fish-swim where it is now.
     * @param {import('../engine/minigames.js').SwimRun} run
     * @param {number[]} gaps
     * @param {number} now  For the tail's beat only.
     */
    drawSwim(run, gaps, now) {
      if (!shown) return;
      const s = FISH_SWIM;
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
    active: () => Boolean(shown),
  };
}
