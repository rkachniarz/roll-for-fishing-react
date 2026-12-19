// The still water's palettes, copied from POND (autumn) and POND_SUMMER in src/scene/pond.js
// (that module imports pixi.js, which this page doesn't load). Every colour the 3D still water is
// drawn and snapped to: the season's, the bobber's (src/scene/sprites.js) and the fish's own
// (their icons' colours, added by the page for the spot's species).

export const POND = {
  skyTop: '#bcc3c8',
  sky: '#cdd2d5',
  skyLow: '#dadfe1',
  pineDark: '#2c3a2a',
  pine: '#3e5034',
  forest: '#55653b',
  olive: '#6f7236',
  bush: '#8e8a3c',
  bushLight: '#aaa34a',
  gold: '#c9a83e',
  ochre: '#b78a33',
  rust: '#94552a',
  hillBirch: '#d8d4c4',
  reedBrown: '#6b5638',
  reedTan: '#97814f',
  reedDry: '#b49d68',
  reedGreen: '#5a6b36',
  reedGreenLight: '#7d8c42',
  cattail: '#45301f',
  waterDeep: '#4d4c51',
  waterDark: '#5c5b61',
  waterMid: '#6d6c72',
  waterLight: '#7f7e84',
  waterSheen: '#908f96',
  waterSky: '#a19fa6',
  waterPale: '#b6b5bb',
  glint: '#d0cfd4',
  reflectDark: '#4d5143',
  reflectOlive: '#5e614d',
  reflectLight: '#707057',
  reflectGold: '#817d5d',
  reflectLog: '#34353a',
  leafOrange: '#c8772a',
  leafGold: '#d8b23a',
  leafBrown: '#7a4a22',
  leafPale: '#c9a66b',
  leafGreen: '#8c9a3c',
  leafLime: '#a8ae3e',
  leafShade: '#6b6a2a',
  barkWhite: '#d6d3c8',
  barkLight: '#b9b6ac',
  barkGrey: '#8e8b83',
  barkDark: '#4f4d48',
  barkBlack: '#2b2a27',
  moss: '#4c5530',
  logLight: '#9c988e',
  log: '#77746c',
  logDark: '#3d3b37',
  twig: '#4a443d',
  twigFine: '#6f6a62',
  reedLeafShadow: '#26302a',
  reedLeafDark: '#3a4b3c',
  reedLeaf: '#56705a',
  reedLeafLight: '#7f9a80',
  reedLeafPale: '#aebfa5',
  reedLeafYellow: '#a9a866',
  reedPlume: '#5c3f35',
  reedPlumeLight: '#5c3f35',
  reedPlumeDark: '#5c3f35',
  pollen: '#c9a53a',
  fluff: '#d8cdbb',
  reedLimeDark: '#5b7a3f',
  reedLime: '#88a656',
  reedLimePale: '#c4d68a',
};

/**
 * The same spot in summer (docs/design/photo-summer-pond.png), POND_SUMMER in src/scene/pond.js: a
 * blue sky for the water to mirror, the shore fresh green, the reed bed green to its tips, the
 * water a dark slate blue. The names stay autumn's, so a "leafGold" here is a sunlit green.
 */
export const POND_SUMMER = {
  ...POND,
  skyTop: '#5b8bd4',
  sky: '#7aa3de',
  skyLow: '#a7c2e7',
  pineDark: '#1e3120',
  pine: '#2e4a2a',
  forest: '#3d672c',
  olive: '#55802f',
  bush: '#7ca636',
  bushLight: '#a5c84b',
  gold: '#97bf3f',
  ochre: '#6c9832',
  rust: '#477529',
  hillBirch: '#d6d7cb',
  reedBrown: '#4c6a2b',
  reedTan: '#79993a',
  reedDry: '#afc867',
  reedGreen: '#5a882e',
  reedGreenLight: '#8db444',
  cattail: '#33421f',
  waterDeep: '#262a3b',
  waterDark: '#32374c',
  waterMid: '#40465d',
  waterLight: '#515871',
  waterSheen: '#666e8a',
  waterSky: '#7f87a4',
  waterPale: '#a9b1cb',
  glint: '#dce2f0',
  reflectDark: '#2d392f',
  reflectOlive: '#394934',
  reflectLight: '#495b3b',
  reflectGold: '#5a6e43',
  reflectLog: '#1c1f28',
  leafOrange: '#3c5a26',
  leafGold: '#5d8030',
  leafBrown: '#24351c',
  leafPale: '#7e9f40',
  leafGreen: '#4e792a',
  leafLime: '#78a43a',
  leafShade: '#2e481f',
  barkWhite: '#c3c2b7',
  barkLight: '#a4a399',
  moss: '#4e692d',
  reedLeafYellow: '#8ea85f',
};

/**
 * The prototype's own additions to summer, not in the 2D painting: white clouds and their grey
 * undersides, the sun, and a darker green and slate for the cloud shadows to land on. Claude's picks.
 */
export const SUMMER_EXTRA = {
  cloud: '#f4f6fa',
  cloudShade: '#d3dae6',
  cloudDark: '#a9b4c6',
  rainCloud: '#7d8796',
  sun: '#fff6d8',
  shadeGreen: '#1a2a1c',
  shadeSlate: '#1d2030',
  rain: '#b9c3d6',
  dragonfly: '#2f7fa8',
  dragonflyLight: '#7fd0e0',
  wing: '#dfe9ee',
};

/** Autumn's clouds, rain and life, from its own greys (the photo's overcast). Claude's picks. */
export const AUTUMN_EXTRA = {
  cloud: '#dadfe1',
  cloudShade: '#bcc3c8',
  cloudDark: '#a19fa6',
  rainCloud: '#7f7e84',
  sun: '#f2ecd8',
  rain: '#b6b5bb',
  dragonfly: '#45301f',
  dragonflyLight: '#97814f',
  wing: '#d0cfd4',
};

/** The bobber's colours (src/scene/sprites.js KEYS: feather, highlight, rim, float) and their shades. */
export const BOBBER_COLOURS = {
  feather: '#d9343f',
  featherLight: '#ff8f8f',
  featherDark: '#8f1f2a',
  rim: '#8a4f2c',
  rimDark: '#5a321c',
  float: '#ecd9a0',
  floatShade: '#bda66c',
  quill: '#f2ecd8',
};

/** The colours cloud shadows fall on, a shade darker each (`shade_<name>`), so the snap keeps their hue. */
const SHADED = ['pineDark', 'pine', 'forest', 'olive', 'bush', 'bushLight', 'gold', 'ochre', 'moss', 'reedGreen', 'reedBrown', 'reedTan', 'waterDeep', 'waterDark', 'waterMid', 'waterLight', 'leafGold', 'leafGreen'];
const darker = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** The pond's palette for a season of the game's (spring looks like summer, as pondSeason does). */
export function paletteFor(season) {
  if (season !== 'summer' && season !== 'spring') return { ...POND, ...AUTUMN_EXTRA };
  const P = { ...POND_SUMMER, ...SUMMER_EXTRA };
  for (const name of SHADED) P[`shade_${name}`] = darker(P[name], 0.74);
  return P;
}
