// The quest check of `npm run content` (8.31, D238): a name read but never set is refused, and so is a read in the
// wrong store (timers apart from flags and counters).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkQuests } from '../tools/quests.mjs';

/** @param {string} name @param {{ set?: string[], read?: string[] }} kinds */
const named = (name, { set = [], read = [] }) => ({
  name,
  set: set.map((kind) => ({ by: 'a', event: 'a', kind, how: 'set' })),
  read: read.map((kind) => ({ by: 'b', event: 'b', kind, how: 'read' })),
  kept: [],
  cleared: [],
});
const check = (/** @type {any} */ n) => {
  /** @type {string[]} */ const errors = [];
  checkQuests(new Map([[n.name, n]]), errors, []);
  return errors;
};

test('a read of a name set in its own store passes', () => {
  assert.deepEqual(check(named('visited', { set: ['flag'], read: ['flag'] })), []);
  assert.deepEqual(check(named('visits', { set: ['counter'], read: ['flag'] })), []);
  assert.deepEqual(check(named('rest', { set: ['timer'], read: ['timer'] })), []);
});

test('a read never set, or set only in the other store, is refused', () => {
  assert.equal(check(named('ghost', { read: ['flag'] })).length, 1);
  assert.match(check(named('visited', { set: ['flag'], read: ['timer'] }))[0], /only ever set as a flag/);
  assert.match(check(named('rest', { set: ['timer'], read: ['flag'] }))[0], /only ever set as a timer/);
});
