// @ts-check
// The balance simulation (DEV_PLAN 9.1) runs on the real engine, and a seed
// gives the same games every time.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { report, simulate } from '../tools/sim.mjs';

test('the simulation plays every class, the same way twice', () => {
  const options = { games: 2, casts: 60 };
  const a = simulate(options);
  assert.deepEqual(Object.keys(a).sort(), ['fish-fighter', 'fishing-wizard', 'rogue-fisher']);
  for (const t of Object.values(a)) {
    assert.equal(t.casts, 120, 'no game stops early');
    assert.ok((t.found.fish ?? 0) > 0 && t.xp > 0);
  }
  assert.deepEqual(simulate(options), a);
  assert.match(report(a, { games: 2, casts: 60, classes: Object.keys(a), strike: [250, 900], perks: 'first' }), /## rogue-fisher/);
});

test('prefer= takes a named perk whenever it is offered', () => {
  // Overwhelm sits at the Fighter's level 7 beside Ambidextrous Angling, which "first" takes (D218).
  const options = { games: 1, casts: 1500, classes: ['fish-fighter'], stats: /** @type {'max'} */ ('max') };
  const plain = simulate(options)['fish-fighter'];
  const preferred = simulate({ ...options, prefer: ['overwhelm'] })['fish-fighter'];
  assert.ok(!plain.perks.overwhelm && plain.perks['ambidextrous-angling'], 'level 7 reached, first perk taken');
  assert.equal(preferred.perks.overwhelm, 1);
});
