// @ts-check
// Fish drawn to swim (R20.1, D131): every fish has a shape, its frames agree
// in size, its colours are its icon's, and it's drawn the same every time;
// from above and from behind too (D230).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '../src/generated/content.js';
import { SWIM_FRAMES, aboveFrames, behindFrames, behindGrid, crop, fishFrames, iconColours, shapeOf } from '../src/scene/fish-art.js';
import { PRESETS } from '../src/scene/fish-shapes.js';
import { iconKeys } from '../src/scene/icons.js';

test('every fish has a shape to swim with', () => {
  const missing = Object.keys(content.fish).filter((id) => !shapeOf(id));
  assert.deepEqual(missing, []);
});

test('a fish\'s frames are all one size, side on and below the surface', () => {
  for (const id of ['common-carp', 'northern-pike', 'mainland-eel', 'giant-freshwater-stingray', 'bull-shark', 'discus']) {
    const f = /** @type {NonNullable<ReturnType<typeof fishFrames>>} */ (fishFrames(id));
    assert.equal(f.side.length, SWIM_FRAMES, id);
    for (const set of [f.side, f.near, f.far]) {
      const [w, h] = [set[0][0].length, set[0].length];
      assert.ok(set.every((g) => g.length === h && g.every((row) => row.length === w)), `${id}: frames differ in size`);
    }
    assert.equal(f.gulp.length, f.side[0].length, `${id}: the gulp frame`);
    // Hard pixels: every pixel a colour or nothing.
    assert.ok(f.side[0].flat().every((c) => c === '' || /^#[0-9a-f]{6}$/.test(c)), id);
    // The far view is the smaller drawing.
    assert.ok(f.far[0][0].length < f.near[0][0].length, `${id}: far is smaller`);
  }
});

test('its colours come from its icon', () => {
  const keys = Object.values(iconKeys('fish/carp'));
  const c = iconColours('fish/carp');
  for (const role of /** @type {const} */ (['back', 'flank', 'belly'])) assert.ok(keys.includes(c[role]), role);
});

test('the same fish is drawn the same every time', () => {
  assert.deepEqual(fishFrames('perch'), fishFrames('perch'));
});

test('every preset says how its body looks from above, and every fish has it (D230)', () => {
  for (const [name, p] of Object.entries(PRESETS)) {
    assert.ok(p.above?.width?.length && p.above.width[0][0] === 0 && p.above.width.at(-1)?.[0] === 1, `${name}: width from snout to tail`);
    assert.ok(typeof p.above.pectoral === 'number', `${name}: pectoral`);
  }
  for (const id of Object.keys(content.fish)) assert.ok(shapeOf(id)?.above?.width, id);
});

test('from above and from behind: every frame one size, hard pixels, a ray has neither (D230)', () => {
  for (const id of ['common-carp', 'northern-pike', 'mainland-eel', 'wels-catfish', 'sterlet', 'discus']) {
    const sets = [aboveFrames(id, 8), aboveFrames(id, 3), behindFrames(id)];
    for (const set of sets) {
      assert.ok(set, id);
      assert.equal(set.length, SWIM_FRAMES, id);
      const [w, h] = [set[0][0].length, set[0].length];
      assert.ok(set.every((g) => g.length === h && g.every((row) => row.length === w)), `${id}: frames differ in size`);
      assert.ok(set.flat(2).every((c) => c === '' || /^#[0-9a-f]{6}$/.test(c)), id);
    }
    // Heading left the fish is long and low; heading down, tall and narrow.
    const left = /** @type {string[][][]} */ (aboveFrames(id, 8))[0];
    const down = /** @type {string[][][]} */ (aboveFrames(id, 4))[0];
    assert.ok(left[0].length > left.length && down.length > down[0].length, `${id}: turned`);
  }
  assert.equal(aboveFrames('giant-freshwater-stingray', 8), null);
  assert.equal(behindFrames('giant-freshwater-stingray'), null);
});

test('the view from behind is as tall as the side outline and as wide as `above` (D230)', () => {
  const s = /** @type {NonNullable<ReturnType<typeof shapeOf>>} */ (shapeOf('common-carp'));
  // Only the body: no fins, no tail, no barbels.
  const bare = { ...s, dorsal: [], anal: [], pectoral: null, pelvic: null, barbels: undefined, tailLen: 0.001 };
  const size = (/** @type {typeof s} */ shape) => {
    const g = crop([behindGrid(shape, 0)])[0];
    return { w: g[0].length, h: g.length };
  };
  const base = size(bare);
  const wider = size({ ...bare, above: { ...s.above, width: (s.above?.width ?? []).map(([u, v]) => /** @type {[number, number]} */ ([u, v * 2])) } });
  const deeper = size({ ...bare, deep: s.deep * 2 });
  assert.ok(wider.w > base.w * 1.6 && Math.abs(wider.h - base.h) <= 1, `wider: ${JSON.stringify([base, wider])}`);
  assert.ok(deeper.h > base.h * 1.6 && Math.abs(deeper.w - base.w) <= 1, `deeper: ${JSON.stringify([base, deeper])}`);
});
