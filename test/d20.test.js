// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACES, NORMALS, NUMBERS, VERTS, apply, restPose } from '../src/scene/d20.js';

test('a d20 has every number once, opposite faces adding up to 21', () => {
  assert.deepEqual([...NUMBERS].sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
  NORMALS.forEach((n, i) => {
    const opposite = NORMALS.findIndex((m) => Math.abs(n[0] + m[0]) + Math.abs(n[1] + m[1]) + Math.abs(n[2] + m[2]) < 1e-9);
    assert.equal(NUMBERS[i] + NUMBERS[opposite], 21);
  });
});

test('at rest, the number rolled faces the viewer, its triangle pointing up (D99)', () => {
  for (let number = 1; number <= 20; number++) {
    const pose = restPose(number);
    const face = NUMBERS.indexOf(number);
    const n = apply(pose, NORMALS[face]);
    assert.ok(n[2] > 0.999999, `${number} faces the viewer`);
    // No other face is turned as far towards the viewer.
    NORMALS.forEach((m, i) => i !== face && assert.ok(apply(pose, m)[2] < 0.8));
    const corner = apply(pose, VERTS[FACES[face][0]]);
    assert.ok(Math.abs(corner[0]) < 1e-9 && corner[1] > 0, `${number}'s first corner is straight up`);
  }
});

// ---------- The d6 (8.21), borrowed from SuperRollies ----------

test('a d6 has every number once, opposite faces adding up to 7, each face a square of four corners', async () => {
  const D6 = await import('../src/scene/d6.js');
  assert.deepEqual([...D6.NUMBERS].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
  D6.NORMALS.forEach((n, i) => {
    const opposite = D6.NORMALS.findIndex((m) => n[0] + m[0] === 0 && n[1] + m[1] === 0 && n[2] + m[2] === 0);
    assert.equal(D6.NUMBERS[i] + D6.NUMBERS[opposite], 7);
    assert.equal(D6.FACES[i].length, 4);
    assert.equal(D6.PIPS[D6.NUMBERS[i]].length, D6.NUMBERS[i], 'as many pips as its number');
  });
  // Counter-clockwise seen from outside, as dice.js fills them.
  D6.FACES.forEach((f, i) => {
    const [a, b, c] = f.map((v) => D6.VERTS[v]);
    const turn = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    assert.ok(turn[0] * D6.NORMALS[i][0] + turn[1] * D6.NORMALS[i][1] + turn[2] * D6.NORMALS[i][2] > 0, `face ${D6.NUMBERS[i]}`);
  });
});

test('at rest, the d6 shows the number rolled, nearly square on the page, its pips upright, its top and right peeking', async () => {
  const D6 = await import('../src/scene/d6.js');
  for (let number = 1; number <= 6; number++) {
    const pose = D6.restPose(number);
    const face = D6.NUMBERS.indexOf(number);
    const z = apply(pose, D6.NORMALS[face])[2];
    assert.ok(z >= 0.8, `${number} faces the viewer, near enough for round pips (dice.js)`);
    // No other face is turned far enough to the viewer for its pips to show (dice.js prints from 0.45).
    D6.NORMALS.forEach((m, i) => i !== face && assert.ok(apply(pose, m)[2] < 0.45));
    const up = apply(pose, D6.FACE_AXES[face].up);
    assert.ok(Math.abs(up[0]) < 0.2 && up[1] > 0.9, `${number}'s pips upright`);
    const top = D6.NORMALS.findIndex((m) => apply(pose, m)[1] > 0.9);
    assert.ok(top >= 0 && apply(pose, D6.NORMALS[top])[2] > 0, 'its top face shows');
  }
});
