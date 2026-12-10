// The pictures under the water (D159) are painted UNDER_DRIFT wider than they are shown, the extra on
// the right, for a minigame's background to slide into (src/scene/deep.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNDER_DRIFT } from '../src/scene/deep.js';
import { stream } from '../src/scene/swamp-pixels.js';
import { SILT_DRIFT, paintSwampUnder, swampUnderStill } from '../src/scene/swamp-under.js';
import { POND_SILT_DRIFT, paintPondUnder } from '../src/scene/pond-under.js';
import { REEDY_SILT_DRIFT, paintReedyUnder } from '../src/scene/reedy-under.js';
import { RIVER_SILT_DRIFT, paintRiverUnder } from '../src/scene/river-under.js';

/** The part of each picture a view shows: the painting's width (D93). */
const SHOWN = 320;
const PICTURES = /** @type {const} */ ([
  ['swamp', paintSwampUnder, SILT_DRIFT],
  ['pond', paintPondUnder, POND_SILT_DRIFT],
  ['reedy', paintReedyUnder, REEDY_SILT_DRIFT],
  ['river', paintRiverUnder, RIVER_SILT_DRIFT],
]);

for (const [name, paint, drift] of PICTURES) {
  test(`under the ${name}: every layer is UNDER_DRIFT wider on the right, its water filling it`, () => {
    const layers = paint(stream(5));
    const wide = SHOWN + UNDER_DRIFT;
    assert.equal(layers.back.w, wide);
    assert.equal(layers.front.w, wide);
    assert.equal(layers.silt.w, wide + 2 * drift);
    for (const frame of /** @type {any} */ (layers).light ?? []) assert.equal(frame.w, wide);
    // The water and what's behind it reach every pixel of the extra columns too.
    for (let y = 0; y < layers.back.h; y++) {
      for (let x = SHOWN; x < wide; x++) assert.ok(layers.back.px[y * wide + x] >= 0, `${name}: a hole at ${x},${y}`);
    }
    // Silt drifts in the extra columns as in the rest.
    let specks = 0;
    for (let y = 0; y < layers.silt.h; y++) {
      for (let x = SHOWN + 2 * drift; x < layers.silt.w; x++) if (layers.silt.px[y * layers.silt.w + x] >= 0) specks++;
    }
    assert.ok(specks > 0, `${name}: no silt in the extra columns`);
  });
}

test('the same seed paints the same picture under the water', () => {
  const a = paintSwampUnder(stream(9));
  const b = paintSwampUnder(stream(9));
  assert.deepEqual(a.back.px, b.back.px);
  assert.deepEqual(a.front.px, b.front.px);
});

test("the art sheet's still is the part shown, 320 wide", () => {
  assert.equal(swampUnderStill(stream(3)).length, SHOWN * 256 * 4);
});
