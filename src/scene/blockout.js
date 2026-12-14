// @ts-check
// Block-outs (CR-5): a place drawn as plain boxes in a simple 3D view, the
// stand-in between today's squares and the painted scene. The owner plans
// each place on paper, a clean floor plan follows, then a box block-out; the
// owner prefers those to flat squares, so the game draws them until the
// painting comes. A block-out is data: a room (its walls, floor, ceiling) and
// boxes in metres, seen by one camera; this file projects them onto the play
// area (256×256) with a plain one-point perspective and fills the faces in
// flat colours, far to near. Placeholder art (D105).
//
// Coordinates: x across from the left wall, y up from the floor, z away from
// the near wall (the viewer's back). A wall panel (a window, a picture) is a
// rectangle on the far wall, or on the left or right wall.
//
// Trap: points are rounded to whole pixels (R7.3) before they're drawn, so a
// face's edges don't smear; a box that reaches behind the camera (z at or
// before the camera's) is skipped, never drawn inside out.

/**
 * @typedef {{ x: number, z: number, eye: number, f: number, cy: number, cx?: number }} Camera  Where the eye stands
 *   (metres), its height, the focal length in pixels and the horizon's row in the play area; `cx`, the column straight
 *   ahead lands on (the middle, 128, unless the view is shifted sideways to fit something in, as the inn's is).
 * @typedef {{ w: number, d: number, h: number, floor: string, ceiling: string, left: string, right: string, back: string,
 *   boards?: string }} Room  Its size in metres and colours; `boards`, lines across the floor.
 * @typedef {{ x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top: string, front: string,
 *   side: string }} Box  A box in metres, its top, the face towards the viewer and the side towards the middle.
 * @typedef {{ wall: 'back' | 'left' | 'right', a0: number, a1: number, y0: number, y1: number, colour: string }} Panel
 *   A flat rectangle on a wall: along it from a0 to a1 (x on the back wall, z on a side wall), y0 to y1 up.
 * @typedef {{ camera: Camera, room: Room, panels?: Panel[], boxes: Box[] }} Blockout
 */

/**
 * Where a point lands in the play area, in whole pixels.
 * @param {Camera} c @param {number} x @param {number} y @param {number} z
 * @returns {[number, number]}
 */
export function project(c, x, y, z) {
  const depth = z - c.z;
  return [Math.round((c.cx ?? 128) + (c.f * (x - c.x)) / depth), Math.round(c.cy - (c.f * (y - c.eye)) / depth)];
}

/**
 * Draws a block-out into a Graphics, the play area starting at `offset` in it.
 * @param {import('pixi.js').Graphics} g @param {Blockout} b @param {number} offset
 */
export function drawBlockout(g, b, offset) {
  const { camera: c, room: r } = b;
  /** @param {[number, number, number][]} pts @param {string} colour */
  const face = (pts, colour) => {
    if (pts.some(([, , z]) => z <= c.z + 0.05)) return;
    g.poly(pts.flatMap(([x, y, z]) => {
      const [px, py] = project(c, x, y, z);
      return [px + offset, py];
    })).fill(colour);
  };
  // The shell: from just ahead of the eye to the far wall.
  const z0 = c.z + 0.1;
  face([[0, 0, z0], [r.w, 0, z0], [r.w, 0, r.d], [0, 0, r.d]], r.floor);
  if (r.boards) for (let z = 0.5; z < r.d; z += 0.5) {
    const [ax, ay] = project(c, 0, 0, Math.max(z, z0));
    const [bx] = project(c, r.w, 0, Math.max(z, z0));
    g.rect(ax + offset, ay, bx - ax, 1).fill(r.boards);
  }
  face([[0, r.h, z0], [r.w, r.h, z0], [r.w, r.h, r.d], [0, r.h, r.d]], r.ceiling);
  face([[0, 0, z0], [0, 0, r.d], [0, r.h, r.d], [0, r.h, z0]], r.left);
  face([[r.w, 0, z0], [r.w, 0, r.d], [r.w, r.h, r.d], [r.w, r.h, z0]], r.right);
  face([[0, 0, r.d], [r.w, 0, r.d], [r.w, r.h, r.d], [0, r.h, r.d]], r.back);
  for (const p of b.panels ?? []) {
    if (p.wall === 'back') face([[p.a0, p.y0, r.d], [p.a1, p.y0, r.d], [p.a1, p.y1, r.d], [p.a0, p.y1, r.d]], p.colour);
    else {
      const x = p.wall === 'left' ? 0 : r.w;
      face([[x, p.y0, p.a0], [x, p.y0, p.a1], [x, p.y1, p.a1], [x, p.y1, p.a0]], p.colour);
    }
  }
  // Boxes far to near, so the near ones cover the far.
  for (const k of [...b.boxes].sort((p, q) => q.z1 - p.z1)) {
    if (k.y1 < c.eye) face([[k.x0, k.y1, k.z0], [k.x1, k.y1, k.z0], [k.x1, k.y1, k.z1], [k.x0, k.y1, k.z1]], k.top);
    if (k.x1 < c.x) face([[k.x1, k.y0, k.z0], [k.x1, k.y0, k.z1], [k.x1, k.y1, k.z1], [k.x1, k.y1, k.z0]], k.side);
    if (k.x0 > c.x) face([[k.x0, k.y0, k.z0], [k.x0, k.y0, k.z1], [k.x0, k.y1, k.z1], [k.x0, k.y1, k.z0]], k.side);
    face([[k.x0, k.y0, k.z0], [k.x1, k.y0, k.z0], [k.x1, k.y1, k.z0], [k.x0, k.y1, k.z0]], k.front);
  }
}

/**
 * The player's room at the inn (owner's plan, project thread 2026-12-14): one view from the door, the window
 * onto the Reedy Shore ahead, the bed on the left against the warm chimney wall, the painted chest of drawers
 * (the bank, later) on the right. The chest stands against the far wall's right half, not the right wall as
 * on the plan, so the aquarium on it faces the viewer: the fish swim in a flat rectangle (TANK, below),
 * which a tank seen side-on can't hold. Sizes are guesses. The aquarium itself is drawn by views.js.
 * @type {Blockout}
 */
export const ROOM = {
  camera: { x: 1.7, z: -0.4, eye: 1.55, f: 230, cy: 100 },
  room: { w: 3.4, d: 3.6, h: 2.4, floor: '#9c7a52', ceiling: '#7a5a3a', left: '#b8956a', right: '#c9a678', back: '#d6b588',
    boards: '#8a6a46' },
  panels: [
    // The chimney rising through the left wall, warm from the hearth below.
    { wall: 'left', a0: 1.5, a1: 2.5, y0: 0, y1: 2.4, colour: '#a87862' },
    // The window and what it shows: sky, the lake, reeds; its sill.
    { wall: 'back', a0: 1.0, a1: 1.8, y0: 1.0, y1: 1.75, colour: '#9fc7d8' },
    { wall: 'back', a0: 1.0, a1: 1.8, y0: 1.0, y1: 1.25, colour: '#4f7f8f' },
    { wall: 'back', a0: 1.0, a1: 1.8, y0: 1.08, y1: 1.18, colour: '#5c7a36' },
    { wall: 'back', a0: 1.38, a1: 1.42, y0: 1.0, y1: 1.75, colour: '#3a2a1a' },
    { wall: 'back', a0: 1.0, a1: 1.8, y0: 1.36, y1: 1.4, colour: '#3a2a1a' },
    { wall: 'back', a0: 0.95, a1: 1.85, y0: 0.94, y1: 1.0, colour: '#6b4a2a' },
  ],
  boxes: [
    // The main beam across the ceiling.
    { x0: 0, x1: 3.4, y0: 2.2, y1: 2.4, z0: 2.2, z1: 2.45, top: '#4a321e', front: '#5a3e26', side: '#4a321e' },
    // The bed, head to the far wall: headboard, frame, the duvet pile, the pillow, the footboard.
    { x0: 0, x1: 0.95, y0: 0, y1: 1.0, z0: 3.48, z1: 3.6, top: '#7a5030', front: '#8a5a34', side: '#6a4428' },
    { x0: 0, x1: 0.95, y0: 0, y1: 0.45, z0: 1.5, z1: 3.48, top: '#8a5a34', front: '#9a6a3e', side: '#7a5030' },
    { x0: 0.05, x1: 0.9, y0: 0.45, y1: 0.72, z0: 1.55, z1: 3.45, top: '#c7564a', front: '#b44c40', side: '#a04238' },
    { x0: 0.12, x1: 0.83, y0: 0.72, y1: 0.9, z0: 3.05, z1: 3.45, top: '#f4eedf', front: '#e6dcc6', side: '#d8ccb2' },
    { x0: 0, x1: 0.95, y0: 0, y1: 0.6, z0: 1.44, z1: 1.5, top: '#7a5030', front: '#8a5a34', side: '#6a4428' },
    // The chest of drawers, painted dark green (Pomeranian painted furniture), its drawers' yellow lines.
    { x0: 2.0, x1: 3.35, y0: 0, y1: 0.85, z0: 3.05, z1: 3.6, top: '#3b6b54', front: '#2f5a46', side: '#2a5040' },
    { x0: 2.08, x1: 3.27, y0: 0.27, y1: 0.29, z0: 3.04, z1: 3.05, top: '#d8b84a', front: '#d8b84a', side: '#d8b84a' },
    { x0: 2.08, x1: 3.27, y0: 0.55, y1: 0.57, z0: 3.04, z1: 3.05, top: '#d8b84a', front: '#d8b84a', side: '#d8b84a' },
  ],
};

/**
 * The aquarium's tank in the room, in the play area's pixels, where the fish swim; views.js draws its glass,
 * water and gravel around it. It stands on the chest of drawers in ROOM: move the chest or the camera, and
 * move this with it (test/blockout.test.js checks the two meet).
 */
export const TANK = { x0: 154, y0: 98, x1: 230, y1: 142 };

// The inn (owner's plan, project thread "Design the inn's interior", 2026-12-12/13; the plan and block-out
// pictures are in that thread). Metres from the plan: the main room 8.8 wide, 4.7 from the double door to the
// back wall, 2.6 high; behind the back wall (not shown) the scullery, the kitchen and the larder under the stairs.

/** A small helper for the many boxes in one colour on all three faces. @param {number[]} b @param {string} c @returns {Box} */
const solid = ([x0, x1, y0, y1, z0, z1], c) => ({ x0, x1, y0, y1, z0, z1, top: c, front: c, side: c });

/** Two steps in from the double door, looking at the back wall: the inn's main view. @type {Blockout} */
export const INN = {
  // Shifted 22 px left (cx 106) so the stairs on the right read as stairs (the owner's markup).
  camera: { x: 4.4, z: 0.6, eye: 1.4, f: 165, cy: 96, cx: 106 },
  // The floor is the old elven road's cobbles, polished flat with use; lines across stand in for them.
  room: { w: 8.8, d: 4.7, h: 2.6, floor: '#8a8476', ceiling: '#3a2c20', left: '#5a4430', right: '#5a4430', back: '#6b5238',
    boards: '#77705f' },
  panels: [
    // The serving hatch to the scullery, and the innkeeper's door behind the bar (never passable).
    { wall: 'back', a0: 1.1, a1: 2.2, y0: 0.95, y1: 1.35, colour: '#2a1c12' },
    { wall: 'back', a0: 5.0, a1: 5.55, y0: 0, y1: 1.9, colour: '#3e2a1a' },
  ],
  boxes: [
    // The hatch's sill.
    { x0: 1.05, x1: 2.25, y0: 0.9, y1: 0.95, z0: 4.58, z1: 4.7, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    // The stairs up to the player's room on the right, rising away (the larder is under them); far steps first.
    ...[6, 5, 4, 3, 2, 1, 0].map((i) => ({ x0: 7.2, x1: 8.8, y0: 0, y1: 0.25 * (i + 1), z0: 3.7 + 0.14 * i, z1: 4.7,
      top: '#9a7a52', front: '#7a5c3a', side: '#6a4e30' })),
    // The bottles on two shelves behind the bar.
    ...[1.1, 1.5].flatMap((y) => [
      { x0: 5.65, x1: 6.5, y0: y, y1: y + 0.05, z0: 4.55, z1: 4.7, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
      ...[0, 1, 2, 3, 4, 5].map((k) => solid([5.7 + 0.12 * k, 5.76 + 0.12 * k, y + 0.05, y + 0.28, 4.58, 4.64], k % 3 === 2 ? '#8a3b3b' : '#3e6a4a')),
    ]),
    // The hearth: its body, the smoke hood above, the mantle with jugs, the dark mouth.
    { x0: 2.8, x1: 4.6, y0: 0, y1: 1.5, z0: 4.2, z1: 4.7, top: '#8a7a68', front: '#8a7a68', side: '#6a5a4a' },
    { x0: 3.0, x1: 4.4, y0: 1.58, y1: 2.6, z0: 4.55, z1: 4.7, top: '#7a6a5a', front: '#7a6a5a', side: '#6a5a4a' },
    { x0: 2.7, x1: 4.7, y0: 1.5, y1: 1.58, z0: 4.1, z1: 4.2, top: '#5a3a22', front: '#5a3a22', side: '#4a2e1a' },
    ...[2.85, 3.0, 4.45].map((x) => solid([x, x + 0.08, 1.58, 1.76, 4.12, 4.18], '#b09070')),
    solid([3.15, 4.25, 0, 0.95, 4.19, 4.2], '#1e120a'),
    // The fire: embers, a flame and its core; the stew's cauldron on its trammel, hung from the crane.
    solid([3.35, 4.05, 0, 0.18, 4.17, 4.19], '#c85a1a'),
    solid([3.6, 3.8, 0.18, 0.38, 4.16, 4.18], '#f0a030'),
    solid([3.66, 3.74, 0.18, 0.3, 4.15, 4.16], '#fff0b0'),
    solid([3.2, 3.8, 0.88, 0.92, 4.12, 4.14], '#222222'),
    solid([3.69, 3.71, 0.55, 0.9, 4.12, 4.14], '#222222'),
    solid([3.55, 3.85, 0.28, 0.55, 4.11, 4.13], '#151515'),
    // Hams in the smoke under the hood.
    ...[3.0, 3.3, 4.2, 4.45].map((x) => solid([x, x + 0.06, 2.25, 2.45, 4.4, 4.45], '#8a3a2a')),
    // Firewood stacked right of the hearth, its log ends.
    { x0: 4.63, x1: 4.97, y0: 0, y1: 0.52, z0: 4.3, z1: 4.65, top: '#6a4a2a', front: '#5a3a20', side: '#4a2e1a' },
    ...[0, 1, 2, 3].flatMap((j) => [0, 1, 2].map((k) => solid([4.66 + 0.11 * k, 4.73 + 0.11 * k, 0.06 + 0.12 * j, 0.13 + 0.12 * j, 4.28, 4.29], '#c8a070'))),
    // The cat's rug on the hearthstones, and low round stools by the fire (square here).
    { x0: 3.0, x1: 4.4, y0: 0, y1: 0.01, z0: 3.75, z1: 4.1, top: '#7a3a2a', front: '#7a3a2a', side: '#7a3a2a' },
    ...[[2.72, 3.92], [4.68, 3.8], [2.5, 3.5]].map(([x, z]) => ({ x0: x - 0.13, x1: x + 0.13, y0: 0, y1: 0.32, z0: z - 0.13,
      z1: z + 0.13, top: '#a07c52', front: '#6a4a2a', side: '#5a3a20' })),
    // The great barrel (hidden behind the bar from here) and the bar; the innkeeper stands between (a hotspot).
    { x0: 6.4, x1: 7.0, y0: 0, y1: 0.95, z0: 3.9, z1: 4.5, top: '#8a6a40', front: '#9a7448', side: '#7a5a38' },
    { x0: 5.0, x1: 7.0, y0: 0, y1: 1.05, z0: 3.3, z1: 3.75, top: '#9a6a40', front: '#6b4226', side: '#5a3620' },
    // The big common table's far end, pulled in from the left wall so it shows (a painter's cheat): tapping it
    // leads to the table's own view (INN_TABLE, D253). Its bench, legs and top.
    { x0: 1.3, x1: 1.56, y0: 0, y1: 0.45, z0: 1.5, z1: 3.4, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    // Only the far legs, ending where the top ends: the painter sorts by the far edge (z1), so the top is laid
    // over them; near legs would be drawn over the top.
    ...[1.8, 2.7].map((x) => solid([x, x + 0.08, 0, 0.7, 3.32, 3.4], '#5a3a22')),
    { x0: 1.75, x1: 2.85, y0: 0.7, y1: 0.78, z0: 1.5, z1: 3.4, top: '#a8824e', front: '#8a6236', side: '#7a5530' },
    // The dice table in the right-hand corner, pulled in the same way, and along towards the door: stools, legs, top, two dice.
    { x0: 5.65, x1: 5.88, y0: 0, y1: 0.45, z0: 2.4, z1: 2.6, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    ...[5.4, 6.05].map((x) => solid([x, x + 0.07, 0, 0.7, 2.28, 2.35], '#5a3a22')),
    { x0: 5.35, x1: 6.15, y0: 0.7, y1: 0.78, z0: 1.8, z1: 2.35, top: '#a8824e', front: '#8a6236', side: '#7a5530' },
    { x0: 5.2, x1: 5.35, y0: 0, y1: 0.45, z0: 1.95, z1: 2.15, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    solid([5.58, 5.63, 0.78, 0.83, 2.0, 2.05], '#f4ecd8'),
    solid([5.82, 5.87, 0.78, 0.83, 2.1, 2.15], '#f4ecd8'),
    // Low beams across the ceiling; a rune carved in the main one.
    ...[1.1, 2.0, 2.9, 3.9].map((z) => ({ x0: 0, x1: 8.8, y0: 2.4, y1: 2.6, z0: z, z1: z + 0.18, top: '#2a1e14', front: '#4a3422', side: '#3a2a1a' })),
    solid([4.36, 4.44, 2.46, 2.54, 2.88, 2.9], '#c8a060'),
    // The candle wheel over the big table: its rope, ring and candles.
    solid([2.29, 2.31, 1.95, 2.4, 2.49, 2.51], '#222222'),
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
      const x = 2.3 + 0.45 * Math.cos((i * Math.PI) / 4), z = 2.5 + 0.45 * Math.sin((i * Math.PI) / 4);
      return [solid([x - 0.04, x + 0.04, 1.93, 1.95, z - 0.02, z + 0.02], '#3a2a1a'), solid([x - 0.01, x + 0.01, 1.95, 2.0, z - 0.01, z + 0.01], '#f0e0b0'),
        solid([x - 0.01, x + 0.01, 2.0, 2.03, z - 0.01, z + 0.01], '#ffd060')];
    }),
  ],
};

/**
 * The big common table, from the player's own seat on its near bench (the owner's plan, 2026-12-12): people sit
 * across on the far bench facing the player, never with their backs turned (the theatre's rule). Looking at the
 * main room's left wall, so here x runs from the front wall (left) to the back wall (right) and z from the stairs'
 * end of the room to the left wall. Shown at the inn's big table, its own spot (D253): the inn's table hotspot leads there.
 * @type {Blockout}
 */
export const INN_TABLE = {
  camera: { x: 1.85, z: 6.18, eye: 1.28, f: 150, cy: 84 },
  room: { w: 4.7, d: 8.8, h: 2.6, floor: '#8a8476', ceiling: '#3a2c20', left: '#5a4430', right: '#5a4430', back: '#6b5238',
    boards: '#77705f' },
  panels: [
    // Kashubian embroidery on the wall behind the far bench (its pattern a stand-in), a window, the front window
    // on the left and the serving hatch on the right.
    { wall: 'back', a0: 1.4, a1: 2.35, y0: 1.15, y1: 1.95, colour: '#efe8d8' },
    ...[[1.52, 1.42, '#1d5fa8'], [1.64, 1.58, '#5aa0d8'], [2.04, 1.42, '#2e8a3e'], [2.16, 1.58, '#e0c020'], [2.24, 1.42, '#7a3a8a']].map(
      ([a, y, colour]) => /** @type {Panel} */ ({ wall: 'back', a0: Number(a), a1: Number(a) + 0.06, y0: Number(y), y1: Number(y) + 0.06, colour: String(colour) })),
    { wall: 'back', a0: 1.8, a1: 1.95, y0: 1.42, y1: 1.58, colour: '#c83030' },
    { wall: 'back', a0: 3.0, a1: 3.9, y0: 1.0, y1: 1.85, colour: '#4a6a8a' },
    { wall: 'back', a0: 3.44, a1: 3.46, y0: 1.0, y1: 1.85, colour: '#2a3a4a' },
    { wall: 'back', a0: 3.0, a1: 3.9, y0: 1.41, y1: 1.43, colour: '#2a3a4a' },
    { wall: 'left', a0: 6.35, a1: 7.4, y0: 0.95, y1: 1.85, colour: '#4a6a8a' },
    { wall: 'right', a0: 6.6, a1: 7.7, y0: 0.95, y1: 1.35, colour: '#2a1c12' },
  ],
  boxes: [
    // A shelf of tankards on the left.
    { x0: 0.2, x1: 1.1, y0: 1.5, y1: 1.55, z0: 8.72, z1: 8.8, top: '#8a6a44', front: '#8a6a44', side: '#7a5a3a' },
    ...[0, 1, 2, 3].map((k) => ({ x0: 0.3 + 0.2 * k, x1: 0.4 + 0.2 * k, y0: 1.28, y1: 1.48, z0: 8.7, z1: 8.79, top: '#b09070', front: '#9a7a5a', side: '#8a6a4a' })),
    // The far bench, where people sit facing the player; the table's far legs (ending with
    // its top, so the top covers them), its top, the end bench; the player's mug.
    { x0: 0.3, x1: 3.4, y0: 0, y1: 0.45, z0: 8.34, z1: 8.6, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    ...[0.4, 3.25].map((x) => solid([x, x + 0.08, 0, 0.7, 8.07, 8.15], '#5a3a22')),
    { x0: 0.3, x1: 3.4, y0: 0.7, y1: 0.78, z0: 6.75, z1: 8.15, top: '#a8824e', front: '#8a6236', side: '#7a5530' },
    { x0: 0.04, x1: 0.18, y0: 0, y1: 0.45, z0: 6.85, z1: 8.05, top: '#a07c52', front: '#8a6a44', side: '#7a5a3a' },
    { x0: 2.32, x1: 2.39, y0: 0.78, y1: 0.9, z0: 6.95, z1: 7.02, top: '#c8b090', front: '#b09070', side: '#907050' },
    // The beams, seen along their length, and the candle wheel overhead.
    ...[1.1, 2.0, 2.9, 3.9].map((x) => ({ x0: x, x1: x + 0.18, y0: 2.4, y1: 2.6, z0: 6.3, z1: 8.8, top: '#2a1e14', front: '#4a3422', side: '#3a2a1a' })),
    solid([1.84, 1.86, 1.95, 2.4, 7.44, 7.46], '#222222'),
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
      const x = 1.85 + 0.45 * Math.cos((i * Math.PI) / 4), z = 7.45 + 0.45 * Math.sin((i * Math.PI) / 4);
      return [solid([x - 0.04, x + 0.04, 1.93, 1.95, z - 0.02, z + 0.02], '#3a2a1a'), solid([x - 0.01, x + 0.01, 1.95, 2.0, z - 0.01, z + 0.01], '#f0e0b0'),
        solid([x - 0.01, x + 0.01, 2.0, 2.03, z - 0.01, z + 0.01], '#ffd060')];
    }),
  ],
};
