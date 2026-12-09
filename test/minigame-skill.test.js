// The Claude Desktop skill for minigame prototypes (D227, tools/minigame-skill.mjs): its template carries the game's
// own RNG and dice, keeps to the contract it teaches (no Math.random or clock in its rules), and its example game
// plays: the same seed and taps replay the same run, and a run left alone is lost.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { skillFiles, styleMarkdown, template, zip } from '../tools/minigame-skill.mjs';
import { createRng } from '../src/rng.js';
import { diceFor } from '../src/dice.js';

/** The code of one `// ===== NAME =====` section of the template's script. */
function section(/** @type {string} */ page, /** @type {string} */ name) {
  const m = page.match(new RegExp(`// ===== ${name} =====\\n([\\s\\S]*?)(?=// ===== [A-Z]+ =====|</script>)`));
  assert.ok(m, `the template has its ${name} section`);
  return m[1];
}

/** The example's rules, run in Node: the RNG, words, knobs and rules sections, with nothing of the page. */
function rules() {
  const page = template();
  const code = ['RNG', 'WORDS', 'KNOBS', 'RULES'].map((s) => section(page, s)).join('\n');
  return new Function(`${code}\nreturn { start, step, tap, KNOBS, createRng, diceFor };`)();
}

const VIEW = { left: 0, right: 256, horizon: 110 };

/** Plays a run for `seconds`, tapping each minnow once it is below `low`. */
function play(game, seed, seconds, low = Infinity) {
  let run = game.tap(game.start(seed, VIEW), null);
  for (let t = 0; t < seconds && !run.over; t += 1 / 120) {
    run = game.step(run, 1 / 120, VIEW);
    for (const m of run.minnows) if (m.y > low) run = game.tap(run, { x: m.x, y: m.y });
  }
  return run;
}

test('the template carries the game\'s own RNG and dice, unchanged in what they draw', () => {
  const game = rules();
  const a = game.createRng(1234);
  const b = createRng(1234);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
  assert.deepEqual(
    Array.from({ length: 20 }, (_, i) => game.diceFor(game.createRng(i)).roll20()),
    Array.from({ length: 20 }, (_, i) => diceFor(createRng(i)).roll20()),
  );
});

test('the template keeps the contract it teaches: no Math.random or clock in its rules', () => {
  const body = section(template(), 'RULES').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(body, /Math\.random|Date\.now|performance\.now|document\.|window\./);
});

test('the example plays: nothing before the first tap, a run left alone is lost, a seed replays the same run', () => {
  const game = rules();
  const idle = game.step(game.start(7, VIEW), 5, VIEW);
  assert.equal(idle.started, false);
  assert.equal(idle.minnows.length, 0);
  assert.equal(play(game, 7, 120).over, 'lost');
  const one = play(game, 99, 60, 150);
  const two = play(game, 99, 60, 150);
  assert.deepEqual(one, two);
  assert.ok(one.fx.some((f) => f.kind === 'toss') || one.got > 0, 'taps on low minnows roll');
});

test('the skill zips its files, the template with its RNG put in, and the pictures when taken', () => {
  const v = { commit: 'abc1234', date: '2026-12-09', uncommitted: false, built: '2026-12-09', kit: '' };
  const files = skillFiles(v);
  assert.deepEqual([...files.keys()].sort(), [
    'minigame-prototype/SKILL.md',
    'minigame-prototype/reference/fish-bombs-draw.js',
    'minigame-prototype/reference/fish-bombs-rules.js',
    'minigame-prototype/reference/style.md',
    'minigame-prototype/reference/version.json',
    'minigame-prototype/template.html',
  ]);
  assert.doesNotMatch(String(files.get('minigame-prototype/template.html')), /\/\*@include rng\*\//);
  assert.match(String(files.get('minigame-prototype/SKILL.md')), /^---\nname: minigame-prototype\n/);
  assert.equal(JSON.parse(String(files.get('minigame-prototype/reference/version.json'))).commit, 'abc1234');
  const bytes = zip(new Map([...files, ['minigame-prototype/reference/pictures/x.png', Buffer.from([0x89, 0x50, 0x4e, 0x47])]]));
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), files.size + 1);
});

test('the style reference is the game\'s own: every fish and fishing spot, the docs\' sections, the open creative tasks', () => {
  const style = styleMarkdown({ commit: 'abc1234', date: '2026-12-09', uncommitted: false, built: '2026-12-09' }, []);
  const fish = readdirSync('content/fish').map((f) => JSON.parse(readFileSync(`content/fish/${f}`, 'utf8'))).filter((d) => !d.retired);
  for (const f of fish) assert.ok(style.includes(`| ${f.id} |`), `${f.id} in the fish table`);
  for (const loc of readdirSync('content/locations').map((f) => JSON.parse(readFileSync(`content/locations/${f}`, 'utf8')))) {
    if (loc.town) continue;
    for (const spot of loc.spots) assert.ok(style.includes(`(\`${spot.id}\`)`), `${spot.id} in the places`);
  }
  for (const part of ['### Sizes', '### Style rules', '### Colours', '### Type', '## Sound', '## Tone of voice', '**CR-21**']) assert.ok(style.includes(part), part);
  assert.match(style, /northern-pike \| 40–130 \| rare \| 0 \| yes/);
});
