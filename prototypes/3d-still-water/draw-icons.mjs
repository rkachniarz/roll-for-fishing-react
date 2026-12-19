// The prototype's bag, bucket and default item icon (icons.js), 32×32, no photo: drawn as code (the
// draw-sprite skill). From the repo root: node prototypes/3d-still-water/draw-icons.mjs writes the drafts into
// dist/sprite-drafts/; then the skill's preview.mjs shows them, and `preview.mjs code <draft>` prints the grid
// for icons.js. Option B of the default (a question mark on a tile) is drawn too, for the owner to compare.
import { Canvas, saveDraft } from '../../.claude/skills/draw-sprite/draw.mjs';

// ---------- The bag: a leather satchel with a flap, a buckle and a carrying loop ----------
{
  const C = {
    hi: '#c98a5a', leather: '#a8683f', shade: '#83502f', dark: '#5e3820',
    strap: '#4a2c1a', strapHi: '#6e4630', gold: '#f2c94c', goldDark: '#b8892a', stitch: '#e8c49a',
  };
  const c = new Canvas(32, 32);
  // The carrying loop, two pixels thick, behind the body.
  for (let a = 0; a <= 180; a += 2) {
    const r = (a * Math.PI) / 180;
    c.px(16 + Math.cos(r) * 8, 10 - Math.sin(r) * 7, C.strap);
    c.px(16 + Math.cos(r) * 7, 10 - Math.sin(r) * 6, C.strap);
  }
  for (let a = 30; a <= 110; a += 3) { const r = (a * Math.PI) / 180; c.px(16 + Math.cos(r) * 8, 10 - Math.sin(r) * 7, C.strapHi); }
  // The body, its bottom corners rounded.
  c.rect(4, 11, 24, 16, C.leather).rect(5, 27, 22, 1, C.leather).rect(6, 28, 20, 1, C.shade);
  c.rect(4, 11, 2, 16, C.hi);              // lit side
  c.rect(25, 11, 3, 16, C.shade);          // shaded side
  c.rect(5, 25, 22, 3, C.shade).rect(26, 24, 1, 4, C.dark);
  // The flap over the top half, its lip rounded.
  c.rect(3, 9, 26, 9, C.leather).rect(4, 18, 24, 1, C.leather).rect(6, 19, 20, 1, C.leather);
  c.rect(3, 9, 26, 2, C.hi).rect(26, 11, 3, 7, C.shade).rect(4, 18, 24, 1, C.shade).rect(6, 19, 20, 1, C.dark);
  // Stitches along the flap's edge.
  for (let x = 6; x <= 25; x += 2) c.px(x, 17, C.stitch);
  for (let y = 12; y <= 16; y += 2) { c.px(5, y, C.stitch); c.px(26, y, C.stitch); }
  // The tongue down from the flap to the buckle, and the buckle.
  c.rect(14, 19, 4, 5, C.strap).rect(14, 19, 1, 5, C.strapHi);
  c.rect(13, 21, 6, 4, C.gold).rect(15, 22, 2, 2, C.strap).rect(18, 21, 1, 4, C.goldDark).rect(13, 24, 6, 1, C.goldDark);
  const out = c.outline();
  await saveDraft('dist/sprite-drafts/ui-bag.json', out.toDraft('ui/bag', {
    [C.hi]: 'leather, lit', [C.leather]: 'leather', [C.shade]: 'leather, shaded', [C.dark]: 'leather, deepest shade',
    [C.strap]: 'strap and tongue', [C.strapHi]: 'strap, lit', [C.gold]: 'buckle', [C.goldDark]: 'buckle, shaded', [C.stitch]: 'stitches',
  }));
}

// ---------- The bucket: a wooden pail with iron hoops, water, a tail sticking out ----------
{
  const C = {
    woodHi: '#c99a5e', wood: '#a8773f', woodDark: '#7e5428', seam: '#5e3d1c',
    iron: '#8c9296', ironHi: '#c4cacd', water: '#5fa8c8', waterHi: '#9fd6ea', waterDark: '#3d7f9e',
    fin: '#7fb3c9', finDark: '#4f8aa3',
  };
  const c = new Canvas(32, 32);
  // The handle, a thin iron arc behind.
  for (let a = 0; a <= 180; a += 1.5) { const r = (a * Math.PI) / 180; c.px(16 + Math.cos(r) * 12, 12 - Math.sin(r) * 9, a > 100 && a < 150 ? C.ironHi : C.iron); }
  // The body: tapering staves, top 5..26, bottom 8..23.
  for (let y = 12; y <= 28; y++) {
    const t = (y - 12) / 16;
    const x0 = Math.round(4 + t * 3), x1 = Math.round(27 - t * 3);
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / (x1 - x0);
      const stave = Math.floor(u * 6);
      let col = stave === 0 ? C.woodHi : stave >= 5 ? C.woodDark : stave % 2 ? C.wood : C.woodHi;
      if (stave >= 4 && stave < 5) col = C.wood;
      const edge = Math.abs(u * 6 - Math.round(u * 6)) < 0.5 / ((x1 - x0) / 6) && x > x0 && x < x1;
      c.px(x, y, edge ? C.seam : col);
    }
  }
  // Two iron hoops.
  for (const y of [14, 25]) {
    const t = (y - 12) / 16;
    const x0 = Math.round(4 + t * 3), x1 = Math.round(27 - t * 3);
    c.rect(x0, y, x1 - x0 + 1, 2, C.iron).rect(x0, y, x1 - x0 + 1, 1, C.ironHi);
    c.px(x1, y, C.iron);
  }
  // The rim and the water in it.
  c.ellipse(15.5, 11.5, 11.6, 2.6, C.woodDark);
  c.ellipse(15.5, 11.5, 10, 1.6, C.water);
  c.rect(8, 11, 5, 1, C.waterHi).rect(19, 12, 4, 1, C.waterDark);
  // A fish's tail standing out of the water.
  c.poly([[18, 11], [20, 11], [21, 8], [24, 4], [22, 5], [20, 6], [18, 4], [18, 7]], C.fin);
  c.line(20, 10, 22, 6, C.finDark);
  const out = c.outline();
  await saveDraft('dist/sprite-drafts/ui-bucket.json', out.toDraft('ui/bucket', {
    [C.woodHi]: 'stave, lit', [C.wood]: 'stave', [C.woodDark]: 'stave, shaded, and the rim', [C.seam]: 'between the staves',
    [C.iron]: 'hoops and handle', [C.ironHi]: 'iron, lit', [C.water]: 'water', [C.waterHi]: 'water, glint', [C.waterDark]: 'water, shaded',
    [C.fin]: 'the tail', [C.finDark]: 'the tail, a ray',
  }));
}

// ---------- The default item, option A: a cloth bundle tied with twine ----------
{
  const C = { hi: '#efe3c3', linen: '#d9c9a0', shade: '#b8a57a', dark: '#93805a', twine: '#8a5a2e', twineHi: '#b07a44' };
  const c = new Canvas(32, 32);
  // The gathered corners above the knot.
  c.poly([[15, 13], [9, 4], [7, 7], [12, 13]], C.linen);
  c.poly([[17, 13], [23, 3], [25, 7], [20, 13]], C.shade);
  c.poly([[14, 13], [15, 6], [17, 6], [18, 13]], C.linen);
  c.px(9, 5, C.hi).px(10, 6, C.hi).px(15, 7, C.hi).px(24, 5, C.dark);
  // The round of the bundle.
  c.ellipse(16, 21, 12, 8, C.linen);
  c.ellipse(13, 18, 6, 3, C.hi);
  c.map((x, y, col) => (col && y >= 21 && x >= 21 ? C.shade : col));
  c.map((x, y, col) => (col && y >= 26 ? C.shade : col));
  c.map((x, y, col) => (col && y >= 26 && x >= 22 ? C.dark : col));
  // Folds running down from the knot.
  c.line(13, 15, 9, 22, C.shade).line(19, 15, 22, 21, C.dark).line(16, 16, 16, 24, C.shade);
  // The twine round the neck, a loose end hanging.
  c.rect(12, 12, 9, 2, C.twine).rect(12, 12, 4, 1, C.twineHi);
  c.line(20, 14, 22, 17, C.twine);
  const out = c.outline();
  await saveDraft('dist/sprite-drafts/default-item-bundle.json', out.toDraft('default/stuff', {
    [C.hi]: 'linen, lit', [C.linen]: 'linen', [C.shade]: 'linen, shaded', [C.dark]: 'linen, deepest shade', [C.twine]: 'twine', [C.twineHi]: 'twine, lit',
  }));
}

// ---------- The default item, option B: WoW's question mark, carved in a wooden tile ----------
{
  const C = { tile: '#3a2a1e', tileHi: '#5a4330', mark: '#e0393b', markHi: '#ff8a7a', markDark: '#9e2224' };
  const c = new Canvas(32, 32);
  c.rect(3, 3, 26, 26, C.tile).rect(3, 3, 26, 1, C.tileHi).rect(3, 3, 1, 26, C.tileHi);
  const q = [
    '..xxxxxx..',
    '.xxxxxxxx.',
    'xxx....xxx',
    'xxx....xxx',
    '.......xxx',
    '......xxx.',
    '....xxxx..',
    '....xxx...',
    '....xxx...',
    '..........',
    '....xxx...',
    '....xxx...',
  ];
  q.forEach((row, y) => [...row].forEach((k, x) => k === 'x' && c.rect(6 + x * 2, 5 + y * 2, 2, 2, C.mark)));
  c.map((x, y, col) => (col === C.mark && (x === 7 || y === 5 || y === 6) ? C.markHi : col));
  c.map((x, y, col) => (col === C.mark && c.get(x + 1, y + 1) === C.tile ? C.markDark : col));
  const out = c.outline();
  await saveDraft('dist/sprite-drafts/default-item-mark.json', out.toDraft('default/stuff', {
    [C.tile]: 'tile', [C.tileHi]: 'tile, lit edge', [C.mark]: 'question mark', [C.markHi]: 'mark, lit', [C.markDark]: 'mark, shaded',
  }));
}
