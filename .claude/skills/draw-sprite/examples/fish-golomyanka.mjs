// Golomyanka (Comephorus baicalensis), no photo: a translucent pink oilfish, scaleless, big head and eyes,
// huge wing-like pectorals, long low dorsal and anal fins, no pelvics.
import { Canvas, frame, saveDraft } from '../draw.mjs';
const C = {
  back: '#c49a90', upper: '#dbb6aa', flank: '#ebcfc4', belly: '#f7e7df',
  spine: '#b98a80', fin: '#f3ece8', ray: '#b88f86', eye: '#141414', glint: '#ffffff', mouth: '#8f6a62',
};
const c = new Canvas(32, 32);
const f = frame(15.5, 15.5, 28, 30);
const lerp = (pts) => (t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((t - a) / (b - a)) * (vb - va); } return pts.at(-1)[1]; };
const back = lerp([[0, 1.5], [0.06, 3.4], [0.2, 4], [0.45, 3.2], [0.8, 1.3], [0.86, 1]]);
const belly = lerp([[0, 2.2], [0.08, 3.4], [0.3, 3.6], [0.5, 2.8], [0.8, 1.2], [0.86, 1]]);
// Fins first, the body over them.
c.polyAt(f, [[0.84 * 28, 0], [28.5, -4], [27, 0], [28.5, 4]], C.fin);                    // tail
c.polyAt(f, [[0.42 * 28, -2.8], [0.5 * 28, -5.6], [0.8 * 28, -3.4], [0.84 * 28, -1]], C.fin); // dorsal
c.polyAt(f, [[0.4 * 28, 2.8], [0.5 * 28, 5.4], [0.8 * 28, 3.2], [0.84 * 28, 1]], C.fin);    // anal
c.profile(f, back, belly, [C.back, C.upper, C.flank, C.flank, C.belly, C.belly]);
// The great pectoral fin, a wing over the flank.
c.polyAt(f, [[6, 0.5], [9, -0.5], [18, 7.5], [15.5, 9.5], [10, 8.5]], C.fin);
for (const [u0, v0] of [[8, 0.5], [9, 2]]) for (let i = 0; i < 9; i += 2) c.pxAt(f, u0 + i * 0.9, v0 + i * 0.75, C.ray);
for (let u = 13; u < 22; u += 2) { c.pxAt(f, u, -3.6 - (u < 17 ? 1 : 0), C.ray); c.pxAt(f, u + 0.5, 3.4 + (u < 17 ? 1 : 0), C.ray); }
// The spine shows through: every other pixel along the middle.
for (let u = 9; u < 22; u += 2) c.pxAt(f, u, -0.5, C.spine);
// Tail rays.
c.pxAt(f, 26.8, -2.2, C.ray); c.pxAt(f, 26.8, 2.2, C.ray);
// Big mouth and eye.
c.pxAt(f, 0.6, 1.4, C.mouth); c.pxAt(f, 1.6, 1.8, C.mouth); c.pxAt(f, 2.6, 2.0, C.mouth);
const out = c.outline();
const [ex, ey] = f.xy(3.6, -1.2).map(Math.floor);
out.rect(ex, ey, 2, 2, C.eye).px(ex, ey, C.glint);
await saveDraft('dist/sprite-drafts/fish-golomyanka.json', out.toDraft('fish/golomyanka', {
  [C.back]: 'back', [C.upper]: 'upper flank', [C.flank]: 'flank, see-through pink', [C.belly]: 'belly',
  [C.spine]: 'the spine showing through', [C.fin]: 'fins, clear', [C.ray]: 'fin rays', [C.mouth]: 'mouth', [C.eye]: 'eye', [C.glint]: 'eye glint',
}));
