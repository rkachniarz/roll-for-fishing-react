// The sewer ratfish swimming, side on (D131's side view): the axolotl body of its new icon, legs folded back as an
// axolotl's are when it swims, the solid rat's tail undulating. 8 frames to a beat (SWIM_FRAMES). A preview to
// agree the look before it went into the game as `axolotlSide` in src/scene/fish-art.js.
import { Canvas, frame, saveDraft } from '../draw.mjs';
const lerp = (pts) => (t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((t - a) / (b - a)) * (vb - va); } return pts.at(-1)[1]; };
const C = { back: '#4a3c2a', upper: '#5e4c34', flank: '#76623f', belly: '#a8966c', blotch: '#3a2f20',
  ear: '#8a6a5a', earIn: '#d99a9a', leg: '#93805a', legShade: '#6b5a3e', mouth: '#2f261a', whisker: '#d8ccb0', glint: '#e9e6de' };
const L = 34;
const back = lerp([[0, 1.6], [0.06, 3], [0.16, 3.4], [0.22, 2.9], [0.4, 3.2], [0.55, 2.4], [0.75, 1.3], [0.92, 0.7], [1, 0.3]]);
const belly = lerp([[0, 1.8], [0.08, 2.8], [0.16, 2.8], [0.22, 2.6], [0.4, 3.4], [0.55, 2.4], [0.75, 1.1], [0.92, 0.6], [1, 0.3]]);
const frames = [];
for (let k = 0; k < 8; k++) {
  const ph = (k / 8) * Math.PI * 2;
  // The tail's wave, nothing at the hips, growing to the tip.
  const wave = (t) => (t < 0.45 ? 0 : 1.6 * ((t - 0.45) / 0.55) ** 1.4 * Math.sin(ph - t * 7));
  const c = new Canvas(40, 18);
  const f = frame(20, 9, L, 0);
  // Legs folded back along the flank, paddling a little; the far pair darker, behind the body.
  const paddle = Math.sin(ph) * 0.6;
  for (const [u, col, dv] of [[8.5, C.legShade, -0.6], [17.5, C.legShade, -0.6]]) c.polyAt(f, [[u - 1, 1.6 + dv], [u + 1, 1.6 + dv], [u + 4.2, 3.6 + dv - paddle], [u + 3.4, 4.4 + dv - paddle]], col);
  c.profile(f, (t) => back(t) - wave(t), (t) => belly(t) + wave(t), [C.back, C.upper, C.flank, C.belly, C.belly]);
  c.map((x, y, col) => ((col === C.upper || col === C.flank) && (x * 3 + y * 5) % 7 === 0 ? C.blotch : null));
  for (const u of [7.5, 16.5]) {
    c.polyAt(f, [[u - 1, 1.6], [u + 1.2, 1.6], [u + 4.6, 3.8 + paddle], [u + 3.6, 4.8 + paddle]], C.leg);
    c.pxAt(f, u + 5, 4.6 + paddle, C.leg);
  }
  c.ellipse(...f.xy(6.3, -4.2), 2.2, 2, C.ear);
  c.ellipse(...f.xy(6.5, -4.1), 1.1, 1, C.earIn);
  for (const u of [0.6, 1.6, 2.6]) c.pxAt(f, u, 1.4 - (u - 0.6) * 0.1, C.mouth);
  const out = c.outline();
  const [ex, ey] = f.xy(3.8, -1.4).map(Math.floor);
  out.px(ex, ey, '#141414').px(ex + 1, ey, '#141414').px(ex, ey - 1, C.glint);
  for (const [du, dv] of [[-1, -0.4], [-2, -0.9], [-1, 0.9], [-2, 1.5]]) out.pxAt(f, du, dv, C.whisker);
  frames.push(out);
}
for (const [i, fr] of frames.entries()) await saveDraft(`dist/sprite-drafts/swim-sewer-ratfish-${i}.json`, fr.toDraft('swim-sewer-ratfish', {}));

