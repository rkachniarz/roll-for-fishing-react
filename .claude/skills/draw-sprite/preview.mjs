// @ts-check
// Previews of sprite drafts and of the game's own icons, side by side, as one PNG to look at (the
// draw-sprite skill). Each sprite gets a row: enlarged with a pixel grid, then at three times on the dark
// theme's panel and the light theme's tile (about as a phone shows a bag slot), then real size on both.
//
//   node .claude/skills/draw-sprite/preview.mjs <draft.json | icon name>... [out=dist/sprite-drafts/preview.png] [zoom=10]
//   node .claude/skills/draw-sprite/preview.mjs code <draft.json>     the draft as code for src/scene/icons.js
//   node .claude/skills/draw-sprite/preview.mjs anim <out.png> <frame.json>... [zoom=8] [fps=10] [bg=1d3540]
//                                       the frames as an animated PNG (APNG): browsers play it as a GIF, but it keeps
//                                       the exact colours; a viewer that doesn't know it shows the first frame
//
// An icon name is any key of ICONS (`fish/carp`, `item/net`), shown for comparison: put the draft beside
// the icons it should look like it belongs with. Prints a check of each draft too (size, outline, edges,
// colours).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { encodePng } from '../../../tools/sprite-png.mjs';
import { ICONS, iconKeys, KEYS } from '../../../src/scene/icons.js';

/** The page's colours behind an icon (styles.css): the dark theme's panel and the light theme's tile. */
const DARK = '#1d3540';
const LIGHT = '#f7ecd4';
const CHECK = ['#c8c8c8', '#b4b4b4'];
const GRID = '#9a9a9a';
const SHEET = '#2a2a2a';
const GAP = 12;

/** @param {string} hex */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * @typedef {{ name: string, label: string, rows: string[], keys: Record<string, string>, own?: Record<string, string>, notes?: Record<string, string>, draft: boolean }} Sprite
 */

/** @param {string} arg @returns {Promise<Sprite>} */
async function load(arg) {
  if (arg.endsWith('.json')) {
    const d = JSON.parse(await readFile(arg, 'utf8'));
    return { name: d.name, label: arg, rows: d.rows, keys: { ...KEYS, ...d.keys }, own: d.keys, notes: d.notes, draft: true };
  }
  const rows = ICONS[arg];
  if (!rows) throw new Error(`"${arg}" is neither a .json draft nor an icon in src/scene/icons.js`);
  // The first icons were drawn at 16 and are shown doubled (D98), so they're doubled here too.
  const twice = rows.length <= 16 && rows[0].length <= 16;
  const shown = twice ? rows.flatMap((r) => { const d = [...r].map((c) => c + c).join(''); return [d, d]; }) : rows;
  return { name: arg, label: arg + (twice ? ' (drawn at 16, doubled)' : ''), rows: shown, keys: iconKeys(arg), draft: false };
}

/** What a draft breaks of docs/art.md's rules. @param {Sprite} s */
function check(s) {
  const out = [];
  const w = s.rows[0].length;
  const h = s.rows.length;
  if (s.rows.some((r) => r.length !== w)) out.push('rows of different widths');
  const event = s.name.startsWith('event/');
  const want = event ? 64 : 32;
  if (s.name.includes('/') && (w !== want || h !== want)) out.push(`${w}×${h}: ${event ? 'an event picture is 64×64 (D142)' : 'an icon is 32×32 (D98)'}`);
  const at = (/** @type {number} */ x, /** @type {number} */ y) => s.rows[y]?.[x] ?? '.';
  const used = new Set(s.rows.join('').replace(/\./g, ''));
  for (const k of used) if (!s.keys[k]) out.push(`key "${k}" has no colour`);
  let edge = 0;
  let gaps = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = at(x, y);
    if (k === '.') continue;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++;
    if (k !== 'k' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === '.')) gaps++;
  }
  if (edge) out.push(`${edge} pixel(s) touch the square's edge`);
  if (gaps && !s.name.startsWith('weather/')) out.push(`${gaps} pixel(s) meet the background with no outline (k)`);
  const own = [...used].filter((k) => k !== 'k');
  if (own.length > 16) out.push(`${own.length} colours besides the outline: a fish needs 10-14 (merge near ones)`);
  const notes = s.notes ?? {};
  const bare = Object.keys(s.own ?? {}).filter((k) => used.has(k) && !notes[k]);
  if (bare.length) out.push(`no note on what colour(s) ${bare.join(', ')} are for`);
  return out;
}

/** @param {{ w: number, h: number, data: Uint8Array }} img @param {number} x @param {number} y @param {number} w @param {number} h @param {string} c */
function fill(img, x, y, w, h, c) {
  const [r, g, b] = rgb(c);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) img.data.set([r, g, b, 255], (j * img.w + i) * 4);
}

/** @param {any} img @param {Sprite} s @param {number} x @param {number} y @param {number} z @param {string | null} bg  null: a checker with grid lines. */
function draw(img, s, x, y, z, bg) {
  const w = s.rows[0].length;
  const h = s.rows.length;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = s.rows[j][i];
    const back = bg ?? CHECK[(i + j) % 2];
    fill(img, x + i * z, y + j * z, z, z, k === '.' ? back : s.keys[k]);
    if (!bg) {
      fill(img, x + i * z, y + j * z, z, 1, GRID);
      fill(img, x + i * z, y + j * z, 1, z, GRID);
    }
  }
}

/**
 * Frames as an animated PNG, each enlarged `zoom` times on `bg`, looping. Hand-written chunks (acTL, fcTL, fdAT)
 * on top of an ordinary PNG, as tools/sprite-png.mjs writes PNGs: no image library.
 * @param {Sprite[]} frames @param {number} zoom @param {number} fps @param {string} bg
 */
function apng(frames, zoom, fps, bg) {
  const W = (Math.max(...frames.map((f) => f.rows[0].length)) + 2) * zoom;
  const H = (Math.max(...frames.map((f) => f.rows.length)) + 2) * zoom;
  const back = rgb(bg);
  const chunk = (/** @type {string} */ name, /** @type {Buffer} */ body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(name, 'latin1'), body])));
    return Buffer.concat([len, Buffer.from(name, 'latin1'), body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(W, 0);
  header.writeUInt32BE(H, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const control = Buffer.alloc(8);
  control.writeUInt32BE(frames.length, 0); // frames; then plays, 0 = for ever
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('acTL', control)];
  let seq = 0;
  frames.forEach((f, i) => {
    const raw = Buffer.alloc((W * 4 + 1) * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = f.rows[Math.floor(y / zoom) - 1]?.[Math.floor(x / zoom) - 1];
      raw.set([...(k && k !== '.' ? rgb(f.keys[k]) : back), 255], y * (W * 4 + 1) + 1 + x * 4);
    }
    const fc = Buffer.alloc(26);
    fc.writeUInt32BE(seq++, 0);
    fc.writeUInt32BE(W, 4);
    fc.writeUInt32BE(H, 8);
    fc.writeUInt16BE(1, 20); // delay: 1 / fps seconds
    fc.writeUInt16BE(fps, 22);
    parts.push(chunk('fcTL', fc));
    const data = deflateSync(raw);
    if (i === 0) parts.push(chunk('IDAT', data));
    else {
      const n = Buffer.alloc(4);
      n.writeUInt32BE(seq++);
      parts.push(chunk('fdAT', Buffer.concat([n, data])));
    }
  });
  parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'code') {
    const s = await load(args[1]);
    console.log(`  '${s.name}': [`);
    for (const r of s.rows) console.log(`    '${r}',`);
    console.log('  ],');
    console.log(`\n  // OWN_KEYS`);
    console.log(`  '${s.name}': {`);
    const d = JSON.parse(await readFile(args[1], 'utf8'));
    for (const [k, c] of Object.entries(d.keys)) console.log(`    ${/^[A-Za-z_]\w*$/.test(k) ? k : `'${k}'`}: '${c}',${d.notes?.[k] ? ` // ${d.notes[k]}` : ''}`);
    console.log('  },');
    return;
  }
  const opt = (/** @type {string} */ n) => args.find((a) => a.startsWith(`${n}=`))?.slice(n.length + 1);
  if (args[0] === 'anim') {
    const frames = await Promise.all(args.slice(2).filter((a) => !a.includes('=')).map(load));
    await mkdir(dirname(args[1]), { recursive: true });
    await writeFile(args[1], apng(frames, Number(opt('zoom') ?? 8), Number(opt('fps') ?? 10), '#' + (opt('bg') ?? '1d3540').replace('#', '')));
    console.log(`wrote ${args[1]}: ${frames.length} frames`);
    return;
  }
  const out = opt('out') ?? 'dist/sprite-drafts/preview.png';
  const zoom = Number(opt('zoom') ?? 10);
  const sprites = await Promise.all(args.filter((a) => !a.includes('=')).map(load));
  if (!sprites.length) {
    console.log('Usage: preview.mjs <draft.json | icon name>... [out=file.png] [zoom=10] | code <draft.json>');
    process.exitCode = 1;
    return;
  }
  const rowH = (/** @type {Sprite} */ s) => Math.max(s.rows.length * zoom, s.rows.length * 3 + 8);
  const cols = (/** @type {Sprite} */ s) => {
    const w = s.rows[0].length;
    return [w * zoom, w * 3 + 8, w * 3 + 8, w + 8, w + 8];
  };
  const width = GAP + Math.max(...sprites.map((s) => cols(s).reduce((a, b) => a + b + GAP, 0)));
  const height = GAP + sprites.reduce((a, s) => a + rowH(s) + GAP, 0);
  const img = { w: width, h: height, data: new Uint8Array(width * height * 4) };
  fill(img, 0, 0, width, height, SHEET);
  let y = GAP;
  for (const s of sprites) {
    const w = s.rows[0].length;
    const h = s.rows.length;
    let x = GAP;
    draw(img, s, x, y, zoom, null);
    x += w * zoom + GAP;
    for (const [z, bg] of /** @type {[number, string][]} */ ([[3, DARK], [3, LIGHT], [1, DARK], [1, LIGHT]])) {
      fill(img, x, y, w * z + 8, h * z + 8, bg);
      draw(img, s, x + 4, y + 4, z, bg);
      x += w * z + 8 + GAP;
    }
    y += rowH(s) + GAP;
  }
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, encodePng({ width, height, rgba: img.data }));
  console.log(`wrote ${out} (${width}×${height}); top to bottom:`);
  for (const s of sprites) {
    const problems = s.draft ? check(s) : [];
    console.log(`  ${s.label}${s.draft ? (problems.length ? '\n    - ' + problems.join('\n    - ') : '  (checks pass)') : ''}`);
  }
}

await main();
