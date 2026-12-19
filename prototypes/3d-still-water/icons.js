// The prototype's own icons, 32×32 in the game's form (src/scene/icons.js, D98): the bucket and the
// bag the catch flies to (bag.js), and a default for an item with no art of its own. Drawn as code
// with no photo (the draw-sprite skill), 2026-12-19, to replace the game's 16-pixel `ui/bag` and
// `ui/bucket`, which are shown doubled. Registered into the game's `ICONS` and `OWN_KEYS` at load, so
// the game's own `paintIcon`, `iconName` and tooltips (src/ui/links.js) draw them with nothing in
// src/ changed:
//
// - `proto/bag` and `proto/bucket` under names of their own, since `ui/bag` and `ui/bucket` sit above
//   the game's `DRAWN_AT_16` line and would be doubled to 64. Into the game, they replace those two
//   grids, moved below the line.
// - `default/stuff`, the name `iconName` already asks for an item of the category "stuff" with no
//   icon (the game has none, so it falls back to the boot, `default/junk`): a cloth bundle tied with
//   twine, a thing of no telling shape. Junk keeps its boot, treasure its chest, consumables their potion.
//
// Drawn by draw-icons.mjs beside this file, which says how to rerun it.

import { ICONS, OWN_KEYS } from '../../src/scene/icons.js';

/** @type {Record<string, string[]>} */
const GRIDS = {
  'ui/bag': [
    '................................',
    '................................',
    '.............kkkkkkk............',
    '...........kkEFFFFFFkk..........',
    '..........kEEEEEEEEFFFk.........',
    '.........kEEEEkkkkkEEFFk........',
    '........kEEEkk.....kkEFFk.......',
    '........kEEk.........kEFk.......',
    '...kkkkkEEEkkkkkkkkkkkEEEkkkk...',
    '..kAAAAAAAAAAAAAAAAAAAAAAAAAAk..',
    '..kAAAAAAAAAAAAAAAAAAAAAAAAAAk..',
    '..kBBBBBBBBBBBBBBBBBBBBBBBCCCk..',
    '..kBBHBBBBBBBBBBBBBBBBBBBBHCCk..',
    '..kBBBBBBBBBBBBBBBBBBBBBBBCCCk..',
    '..kBBHBBBBBBBBBBBBBBBBBBBBHCCk..',
    '..kBBBBBBBBBBBBBBBBBBBBBBBCCCk..',
    '..kBBHBBBBBBBBBBBBBBBBBBBBHCCk..',
    '..kBBBHBHBHBHBHBHBHBHBHBHBCCCk..',
    '...kCCCCCCCCCCCCCCCCCCCCCCCCk...',
    '...kAADDDDDDDDFEEEDDDDDDDDCCk...',
    '...kAABBBBBBBBFEEEBBBBBBBCCCk...',
    '...kAABBBBBBByyyyyGBBBBBBCCCk...',
    '...kAABBBBBBByyEEyGBBBBBBCCCk...',
    '...kAABBBBBBByyEEyGBBBBBBCCCk...',
    '...kAABBBBBBBGGGGGGBBBBBBCDCk...',
    '...kACCCCCCCCCCCCCCCCCCCCCDCk...',
    '...kACCCCCCCCCCCCCCCCCCCCCDCk...',
    '....kCCCCCCCCCCCCCCCCCCCCCDk....',
    '.....kCCCCCCCCCCCCCCCCCCCCk.....',
    '......kkkkkkkkkkkkkkkkkkkk......',
    '................................',
    '................................',
  ],
  'ui/bucket': [
    '................................',
    '................................',
    '............kkkkkkkkk...........',
    '.........kkkEEEiiiiiikkk........',
    '........kEEEEkkkkkkkiiiGk.......',
    '.......kEEkkk....kGkkGGiik......',
    '......kEEk.......kGGGGIkiik.....',
    '.....kEkk........kGGGkIkkkik....',
    '....kiikkkkkkkkkkkGGGIk..kiik...',
    '...kiikkCCCCCCCCCCGGCICkkkkiik..',
    '...kiCCCFFFFFFFFFFGGIFFCCCkkik..',
    '...kCFFFGGGGGFFFFFFFFFFFFFCkik..',
    '...kACCCFFFFFFFFFFFHHHHCCCCCik..',
    '...kAAAACCCCCCCCCCCCCCCDCCCCk...',
    '...kEEEEEEEEEEEEEEEEEEEEEEEik...',
    '...kiiiiiiiiiiiiiiiiiiiiiiiik...',
    '....kAAAADBBDAAABBBDBBDDCCCk....',
    '....kAAAADBBDAAABBBDBBDDCCCk....',
    '....kAAAADBBDAAABBBDBBDDCCCk....',
    '....kAAAADBBDAAABBBDBBDDCCCk....',
    '.....kAAADBBBDAADBBDBBBDCCCk....',
    '.....kAAADBBDAAABBBDBBDCCCk.....',
    '.....kAAADBBDAAABBBDBBDCCCk.....',
    '.....kAAADBBDAAABBBDBBDCCCk.....',
    '.....kAAADBBDAAABBBDBBDCCCk.....',
    '.....kEEEEEEEEEEEEEEEEEEEik.....',
    '.....kiiiiiiiiiiiiiiiiiiiik.....',
    '......kAAADBBDAABBDBBDCCCk......',
    '......kAAADBBDAABBDBBDCCCk......',
    '.......kkkkkkkkkkkkkkkkkk.......',
    '................................',
    '................................',
  ],
  'default/stuff': [
    '................................',
    '................................',
    '................................',
    '......................kk........',
    '........kk...........kCCk.......',
    '.......kBAk....kk...kCCCDk......',
    '......kBBBAk..kBBk..kCCCCk......',
    '......kBBBBk..kABk.kCCCCCk......',
    '.......kBBBBk.kBBk.kCCCCk.......',
    '........kBBBBkBBBkkCCCCk........',
    '.........kBBBkBBBBCCCCk.........',
    '..........kBBBBBBBCCCk..........',
    '...........kFFFFEEEEEk..........',
    '.........kkkEEEEEEEEEkk.........',
    '.......kkBBBBBBBBBBBEBBkk.......',
    '......kBBBAAACAABBBDBEBBBk......',
    '.....kBBAAAACAAACABBDEBBBBk.....',
    '....kBBAAAAACAAACAABDBEBBBBk....',
    '....kBBAAAACAAAACAABBDBBBBBk....',
    '...kBBBBAAACAAAACABBBDBBBBBBk...',
    '...kBBBBBBCAAAAACBBBBBDBBBBBk...',
    '...kBBBBBBCBBBBBCBBBBCDCCCCCk...',
    '...kBBBBBCBBBBBBCBBBBCCCCCCCk...',
    '....kBBBBBBBBBBBCBBBBCCCCCCk....',
    '....kBBBBBBBBBBBCBBBBCCCCCCk....',
    '.....kBBBBBBBBBBBBBBBCCCCCk.....',
    '......kCCCCCCCCCCCCCCCDDDk......',
    '.......kkCCCCCCCCCCCCCDkk.......',
    '.........kkkCCCCCCCCkkk.........',
    '............kkkkkkkk............',
    '................................',
    '................................',
  ],
};

/** Each icon's own colours, beside the shared `KEYS` (`k` the outline, `y` gold, `i` bucket grey). */
const KEYS = {
  'ui/bag': {
    A: '#c98a5a', // leather, lit
    B: '#a8683f', // leather
    C: '#83502f', // leather, shaded
    D: '#5e3820', // leather, deepest shade
    E: '#4a2c1a', // strap and tongue
    F: '#6e4630', // strap, lit
    G: '#b8892a', // buckle, shaded
    H: '#e8c49a', // stitches
  },
  'ui/bucket': {
    A: '#c99a5e', // stave, lit
    B: '#a8773f', // stave
    C: '#7e5428', // stave, shaded, and the rim
    D: '#5e3d1c', // between the staves
    E: '#c4cacd', // iron, lit
    F: '#5fa8c8', // water
    G: '#9fd6ea', // the tail, and the water's glint
    H: '#3d7f9e', // water, shaded
    I: '#4f8aa3', // the tail, a ray
  },
  'default/stuff': {
    A: '#efe3c3', // linen, lit
    B: '#d9c9a0', // linen
    C: '#b8a57a', // linen, shaded
    D: '#93805a', // linen, deepest shade
    E: '#8a5a2e', // twine
    F: '#b07a44', // twine, lit
  },
};

const RENAME = { 'ui/bag': 'proto/bag', 'ui/bucket': 'proto/bucket' };
for (const [name, rows] of Object.entries(GRIDS)) {
  const as = RENAME[name] ?? name;
  ICONS[as] = rows;
  OWN_KEYS[as] = KEYS[name];
}

/** The bag's and the bucket's icons. */
export const BAG_ICON = 'proto/bag';
export const BUCKET_ICON = 'proto/bucket';
