// ===== BACKDROP =====
// What the game draws behind. Here a view of its own: the inn's hearth, the cat on a rag rug before the fire.
// PLACEHOLDER pictures (CR-21) drawn as code after project files cat-petting/hearth-research.md and the owner's night
// mood photo: a wide floor-level fireplace under a smoke hood, brick jambs, oak mantle beam with a jug, salt box,
// kettle, herbs and onions; firedogs and logs; a black three-legged pot on a saw-toothed trammel from an iron crane;
// a small pot in the coals; poker, tongs, shovel and bellows on the jamb; a settle's end; hearthstones; the rug.
// Two lightings of one drawing (script: cat-petting/art/hearth.py): day, the pot swung over a lively fire; night, a dark
// room, banked embers, the pot swung half off and only steaming. Each comes as a picture and a front layer (pots,
// firedogs, crane) drawn over the flames. Flames, steam and the glow's breathing are looks only, from the page's clock.
// In the game, day or night comes from the time of day (Night, Dawn, Evening: night; assumed).
const BACKGROUND_PICTURES = {
  day: { back: '__DAY__', front: '__DAYFRONT__' },
  night: { back: '__NIGHT__', front: '__NIGHTFRONT__' },
};
const HORIZON = 0;
const pictures = {};
for (const [k, v] of Object.entries(BACKGROUND_PICTURES)) {
  pictures[k] = { back: new Image(), front: new Image() };
  pictures[k].back.src = v.back;
  pictures[k].front.src = v.front;
}
/** Which lighting shows: night unless the address says #day (the page's Day/Night button flips it). */
let lighting = location.hash.includes('day') ? 'day' : 'night';
/** Seconds on the page's clock, for the flicker only. */
let backdropTime = 0;
/** Where the fire burns and the pot hangs, per lighting, in the picture. */
const HEARTH = {
  day: { fire: [160, 58], flames: [[112, 9], [120, 13], [128, 16], [192, 16], [200, 13], [208, 10], [216, 7], [140, 8], [180, 8]], pot: [160, 4], steam: 8, glow: 0 },
  night: { fire: [160, 61], flames: [[134, 3], [146, 5], [158, 4], [171, 6], [184, 3], [197, 4], [210, 2]], pot: [244, 4], steam: 3, glow: 0.06 },
};
const FIRE = { tip: '#e8f0ff', hot: '#ffd27a', mid: '#ff8a2a', low: '#c4401a', steam: '#d8d2c8', glow: '#ff6a2a' };
function glowEllipse(px, cx, cy, rx, ry, colour, alpha) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    px(cx - half, cy + y, half * 2, 1, colour, alpha);
  }
}
function drawBackdrop(px, view) {
  const pic = pictures[lighting];
  const h = HEARTH[lighting];
  if (!pic.back.complete || !pic.back.naturalWidth) { px(0, 0, 256, 256, '#07060a'); return; }
  ctx.drawImage(pic.back, 0, 0, 256, 256);
  // flames: a tongue per column, tapering from a wide base, swaying, its height flickering by a hash of the column and tick
  const tick = Math.floor(backdropTime * 8);
  const [, base] = h.fire;
  h.flames.forEach(([x, tall], i) => {
    const f = tall + (lighting === 'night' ? ((tick * 7 + i * 13) % 3) - 1 : ((tick * 7 + i * 13) % 5) - 2);
    if (f <= 0) return;
    for (let r = 0; r < f; r++) {
      const up = r / f;
      const w = Math.max(1, Math.round((lighting === 'night' ? 3 : 6) * (1 - up)));
      const sway = Math.round(Math.sin(backdropTime * 5 + i * 1.7 + r * 0.45) * up * 2);
      const colour = lighting === 'night' ? (up < 0.4 ? FIRE.mid : up < 0.7 ? FIRE.hot : FIRE.tip) : up < 0.35 ? FIRE.low : up < 0.7 ? FIRE.mid : FIRE.hot;
      px(x + sway - Math.floor(w / 2), base - r, w, 1, colour);
      if (up < 0.6 && w > 2) px(x + sway - Math.floor(w / 2) + 1, base - r, w - 2, 1, FIRE.hot);
    }
  });
  ctx.drawImage(pic.front, 0, 0, 256, 256);
  // steam from the pot, rising and drifting, thinning as it goes
  const [sx, sy] = h.pot;
  for (let k = 0; k < h.steam; k++) {
    const t = (backdropTime * 0.35 + k / h.steam) % 1;
    const y = Math.round(sy - t * 34);
    const x = Math.round(sx - 10 + ((k * 23) % 20) + Math.sin(t * 6 + k) * 3);
    px(x, y, 2, 1, FIRE.steam, 0.35 * (1 - t));
    px(x + 1, y - 1, 1, 1, FIRE.steam, 0.25 * (1 - t));
  }
  // the fire's light breathing on the room at night
  if (h.glow) {
    const a = h.glow * (0.8 + 0.2 * ((tick % 3) / 2));
    for (let r = 1; r <= 4; r++) glowEllipse(px, h.fire[0], h.fire[1] + 20, 30 + r * 26, 8 + r * 10, FIRE.glow, a / r);
  }
}

