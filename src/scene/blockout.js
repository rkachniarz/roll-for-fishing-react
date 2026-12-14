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
 * @typedef {{ x: number, z: number, eye: number, f: number, cy: number }} Camera  Where the eye stands (metres),
 *   its height, the focal length in pixels and the horizon's row in the play area.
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
  return [Math.round(128 + (c.f * (x - c.x)) / depth), Math.round(c.cy - (c.f * (y - c.eye)) / depth)];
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
