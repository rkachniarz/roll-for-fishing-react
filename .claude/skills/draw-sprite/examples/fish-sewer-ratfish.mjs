// Sewer ratfish, the owner's idea (2026-12-11, from an axolotl at the Gdynia aquarium): an axolotl's body - wide
// flat head, small eyes, a smile, four short legs, a long tail - with rat ears where the
// gill frills would be. The owner picked the sewer browns (A) and only the solid part of the tail, no fin.
import { Canvas, frame, saveDraft } from '../draw.mjs';
const lerp = (pts) => (t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((t - a) / (b - a)) * (vb - va); } return pts.at(-1)[1]; };
const SETS = {
  a: { back: '#4a3c2a', upper: '#5e4c34', flank: '#76623f', belly: '#a8966c', fin: '#8a7550', blotch: '#3a2f20',
       ear: '#8a6a5a', earIn: '#d99a9a', leg: '#93805a', mouth: '#2f261a', whisker: '#d8ccb0', glint: '#e9e6de' },
  b: { back: '#d9d3a8', upper: '#e8e3c4', flank: '#f2eedb', belly: '#f7f3e8', fin: '#e6e0c0', blotch: null,
       ear: '#e8b8b4', earIn: '#d9707a', leg: '#f2e4dc', mouth: '#a8786e', whisker: '#c9c2a8', glint: '#ffffff' },
};
for (const C of [SETS.a]) {
  const c = new Canvas(32, 32);
  const L = 29;
  const f = frame(15.5, 16, L, 30);
  const back = lerp([[0, 1.6], [0.06, 3], [0.16, 3.4], [0.22, 2.9], [0.4, 3.2], [0.55, 2.4], [0.75, 1.3], [0.92, 0.7], [1, 0.3]]);
  const belly = lerp([[0, 1.8], [0.08, 2.8], [0.16, 2.8], [0.22, 2.6], [0.4, 3.4], [0.55, 2.4], [0.75, 1.1], [0.92, 0.6], [1, 0.3]]);
  // Legs: short, splayed, with a toe or two.
  for (const u of [7, 15.5]) {
    c.polyAt(f, [[u - 1.2, 1.5], [u + 1.4, 1.5], [u + 1.1, 6.4], [u - 0.6, 6.4]], C.leg);
    c.pxAt(f, u - 1.6, 7, C.leg); c.pxAt(f, u + 0.2, 7.2, C.leg); c.pxAt(f, u + 1.8, 7, C.leg);
  }
  c.profile(f, back, belly, [C.back, C.upper, C.flank, C.belly, C.belly]);
  if (C.blotch) c.map((x, y, col) => ((col === C.upper || col === C.flank) && (x * 3 + y * 5) % 7 === 0 ? C.blotch : null));
  // Rat ears where the frills would be: round, standing up and back from the top of the head.
  c.ellipse(...f.xy(5.4, -4.4), 2.4, 2.1, C.ear, 30);
  c.ellipse(...f.xy(5.6, -4.3), 1.2, 1.1, C.earIn, 30);
  // The smile, under the snout.
  for (const u of [0.6, 1.6, 2.6]) c.pxAt(f, u, 1.4 - (u - 0.6) * 0.1, C.mouth);
  const out = c.outline();
  // Small eye high on the head, whiskers after the outline.
  const [ex, ey] = f.xy(3.6, -1.4).map(Math.floor);
  out.px(ex, ey, '#141414').px(ex + 1, ey, '#141414').px(ex, ey - 1, C.glint);
  for (const [du, dv] of [[-1, -0.4], [-2, -0.8], [-1, 0.9], [-2, 1.6]]) out.pxAt(f, du, dv, C.whisker);
  await saveDraft('dist/sprite-drafts/fish-sewer-ratfish.json', out.toDraft('fish/sewer-ratfish', {
    [C.back]: 'back', [C.upper]: 'upper flank', [C.flank]: 'flank', [C.belly]: 'belly', 
    ...(C.blotch ? { [C.blotch]: 'mottling' } : {}), [C.ear]: 'rat ear', [C.earIn]: 'rat ear, inside', [C.leg]: 'legs',
    [C.mouth]: 'mouth', [C.whisker]: 'whiskers', '#141414': 'eye', [C.glint]: 'eye glint',
  }));
}
