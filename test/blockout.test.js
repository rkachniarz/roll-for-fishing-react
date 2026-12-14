// Block-outs (CR-5, src/scene/blockout.js): the projection, and the room's aquarium standing on its chest of drawers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOM, TANK, project } from '../src/scene/blockout.js';

test('a block-out projects in whole pixels: straight ahead at eye height is the horizon in the middle', () => {
  const c = ROOM.camera;
  assert.deepEqual(project(c, c.x, c.eye, 3), [128, c.cy]);
  const [x, y] = project(c, 0.123, 0.456, 2.789);
  assert.ok(Number.isInteger(x) && Number.isInteger(y));
  // Further away, nearer the middle.
  assert.ok(project(c, 0, 0, 3)[0] > project(c, 0, 0, 1)[0]);
});

test("the room's aquarium stands on the chest of drawers (TANK beside ROOM)", () => {
  const c = ROOM.camera;
  // The only tall box right of the eye; its drawers' lines are a couple of centimetres.
  const chest = ROOM.boxes.find((b) => b.x0 > c.x && b.y1 - b.y0 > 0.5);
  assert.ok(chest);
  const [left, front] = project(c, chest.x0, chest.y1, chest.z0);
  const [right] = project(c, chest.x1, chest.y1, chest.z0);
  const [, back] = project(c, chest.x0, chest.y1, chest.z1);
  // views.js draws the glass 4 px out from TANK at the sides and 6 px below it.
  const bottom = TANK.y1 + 6;
  assert.ok(bottom >= back && bottom <= front + 1, `the glass's foot at ${bottom}, the chest's top from ${back} to ${front}`);
  assert.ok(TANK.x0 - 4 >= left && TANK.x1 + 4 <= right, `the glass ${TANK.x0 - 4}..${TANK.x1 + 4}, the chest ${left}..${right}`);
});
