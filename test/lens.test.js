// @ts-check
// The close-up's lens (17.2, D270): the engine's water seen closer, and back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BACK, BOBBER_LIFT, BOBBER_REACH, CLOSE_WATER, inBox, lensFor, onBobber, onWater } from '../src/scene/lens.js';
import { WATER } from '../src/engine/features.js';
import { shoreY } from '../src/scene/sprites.js';
import { content } from '../src/generated/content.js';

test("the lens puts every spot's water on the close-up's, corner to corner, and back", () => {
  for (const loc of Object.values(content.locations)) {
    for (const spot of /** @type {{ water?: typeof WATER }[]} */ (loc.spots ?? [])) {
      const water = spot.water ?? WATER;
      const lens = lensFor(water);
      assert.deepEqual(lens.see({ x: water.x0, y: water.y0 }), { x: CLOSE_WATER.x0, y: CLOSE_WATER.y0 });
      assert.deepEqual(lens.see({ x: water.x1, y: water.y1 }), { x: CLOSE_WATER.x1, y: CLOSE_WATER.y1 });
      const p = { x: (water.x0 + water.x1) / 2, y: (water.y0 + water.y1) / 2 };
      const back = lens.unsee(lens.see(p));
      assert.ok(Math.abs(back.x - p.x) < 1 && Math.abs(back.y - p.y) < 1);
    }
  }
});

test('the close-up is mostly water, above the sand, and the bank is under it', () => {
  const area = (CLOSE_WATER.x1 - CLOSE_WATER.x0) * (CLOSE_WATER.y1 - CLOSE_WATER.y0);
  assert.ok(CLOSE_WATER.y1 < shoreY(0, 256) - 10, 'the bobber floats clear of the sand');
  assert.ok(area > 0.55 * 256 * 256, 'the cast lands on most of the view');
  assert.ok(BACK.y > CLOSE_WATER.y1 + BOBBER_REACH, 'a tap on the nearest bobber never goes back');
  assert.ok(inBox({ x: 128, y: 250 }, BACK) && !inBox({ x: 128, y: 100 }, BACK));
});

test('only a tap near the bobber strikes', () => {
  const middle = { x: 100, y: 100 - BOBBER_LIFT };
  assert.ok(onBobber({ x: middle.x + BOBBER_REACH - 1, y: middle.y }, { x: 100, y: 100 }));
  assert.ok(!onBobber({ x: middle.x + BOBBER_REACH + 1, y: middle.y }, { x: 100, y: 100 }));
  assert.ok(onBobber({ x: 100, y: 100 }, { x: 100, y: 100 }), 'the float at the waterline too');
  assert.ok(onWater({ x: WATER.x0, y: WATER.y1 }, WATER) && !onWater({ x: WATER.x0 - 1, y: WATER.y0 }, WATER));
});
