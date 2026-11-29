// @ts-check
// The shape of a six-sided die, which number is on which face, where its pips
// go, and how to turn it so a given number faces the viewer (8.21). Pure
// geometry, as d20.js is: no canvas, no PixiJS. dice.js draws it.
//
// Borrowed from SuperRollies (src/d6.js, src/dice.js), the owner's sibling
// project: the standard numbering (opposite faces add up to 7; 1, 2, 3 run
// counter-clockwise round the corner they share, as on Western dice) and the
// pips on a 3×3 grid. SuperRollies cuts the cube's corners off so the physics
// rolls it over; here the die only has to look as if it rolled (D63), so the
// cube stays sharp, which reads better at this size.

import { apply, multiply, rotation } from './d20.js';

/** @typedef {import('./d20.js').Vec} Vec */
/** @typedef {import('./d20.js').Mat} Mat */

/** @param {Vec} a @param {Vec} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {Vec} a @param {Vec} b @returns {Vec} */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Half a side, with the corners on the unit sphere, so the radius is whatever dice.js scales it to. */
export const HALF = 1 / Math.sqrt(3);

/** Each face: its outward normal, its number, and which way is up on it (for the pips). SuperRollies' numbering. */
const AXES = /** @type {{ normal: Vec, number: number, up: Vec }[]} */ ([
  { normal: [0, 1, 0], number: 1, up: [0, 0, -1] },
  { normal: [0, 0, 1], number: 2, up: [0, 1, 0] },
  { normal: [1, 0, 0], number: 3, up: [0, 1, 0] },
  { normal: [-1, 0, 0], number: 4, up: [0, 1, 0] },
  { normal: [0, 0, -1], number: 5, up: [0, 1, 0] },
  { normal: [0, -1, 0], number: 6, up: [0, 0, 1] },
]);

/** The eight corners. */
export const VERTS = /** @type {Vec[]} */ (
  [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * HALF, y * HALF, z * HALF])))
);

/** Each face's four corners, counter-clockwise seen from outside. */
export const FACES = AXES.map(({ normal, up }) => {
  const right = cross(up, normal);
  const corners = VERTS.map((v, i) => ({ i, v })).filter(({ v }) => dot(v, normal) > 0);
  return corners
    .sort((a, b) => Math.atan2(dot(a.v, up), dot(a.v, right)) - Math.atan2(dot(b.v, up), dot(b.v, right)))
    .map(({ i }) => i);
});

/** Each face's outward normal. */
export const NORMALS = AXES.map((a) => a.normal);

/** The number on each face. */
export const NUMBERS = AXES.map((a) => a.number);

/** Each face's right and up, in the die's terms, for laying out its pips. */
export const FACE_AXES = AXES.map(({ normal, up }) => ({ right: cross(up, normal), up }));

/** Where the pips go on a 3×3 grid (column, row from the top), for each number (SuperRollies' PIPS). */
export const PIPS = /** @type {Record<number, [number, number][]>} */ ({
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
});

/**
 * How the d6 sits at rest, turned a little so its top and right faces show:
 * square on to the viewer a cube is a flat square, where the d20 always shows
 * its sides. In radians, about the page's across and up; the top face catches
 * the light from the top left, the right one is in shade.
 */
const TILT = { down: 0.4, left: -0.35 };

/**
 * The die at rest with `number` facing the viewer (+z), nearly square on the
 * page (TILT), its pips upright.
 * @param {number} number  1-6.
 * @returns {Mat}
 */
export function restPose(number) {
  const face = NUMBERS.indexOf(number);
  if (face < 0) throw new Error(`a d6 has no ${number}`);
  const n = NORMALS[face];
  const z = /** @type {Vec} */ ([0, 0, 1]);
  const axis = cross(n, z);
  const turn = Math.hypot(...axis) < 1e-9 ? (dot(n, z) > 0 ? rotation([1, 0, 0], 0) : rotation([1, 0, 0], Math.PI)) : rotation(axis, Math.acos(Math.max(-1, Math.min(1, dot(n, z)))));
  // Then spin it about z until the face's up is straight up the page.
  const up = apply(turn, FACE_AXES[face].up);
  const square = multiply(rotation(z, Math.PI / 2 - Math.atan2(up[1], up[0])), turn);
  return multiply(rotation([0, 1, 0], TILT.left), multiply(rotation([1, 0, 0], TILT.down), square));
}
