// Mainland eel (Anguilla anguilla), no photo: the yellow eel, olive-brown back, yellowish belly, one long fin
// round the tail, a small pectoral, a pointed head with the lower jaw a touch longer. In an S, to fill the square.
import { Canvas, frame, saveDraft } from '../draw.mjs';
const C = {
  back: '#3d3c22', upper: '#5a5832', flank: '#7d7744', belly: '#d8cc8a', fin: '#6b6638', finEdge: '#4d4a2a',
  eye: '#141414', glint: '#e9e6de', gill: '#2f2e1a',
};
const c = new Canvas(32, 32);
const f = frame(15, 15.5, 33, 40);
const wave = (t) => 3.2 * Math.sin(Math.PI * 2 * t * 0.85 + 0.2);
const w = (t) => (t < 0.07 ? 0.8 + t * 20 : t > 0.75 ? 2.2 * (1 - (t - 0.75) / 0.25) + 0.2 : 2.2);
const fin = (t) => 1.3 * Math.min(1, (1 - t) / 0.12);
// The fin along back and belly, then the body over it.
c.profile(f, (t) => (t > 0.35 ? w(t) + fin(t) : 0) - wave(t), (t) => (t > 0.45 ? w(t) + fin(t) : 0) + wave(t), [C.finEdge, C.fin, C.fin, C.fin, C.fin, C.fin, C.finEdge]);
c.profile(f, (t) => w(t) - wave(t), (t) => w(t) * 0.9 + wave(t), [C.back, C.upper, C.flank, C.belly]);
// Pectoral, behind the head.
c.polyAt(f, [[5.5, 1.2 + wave(0.15)], [7, 3.8 + wave(0.18)], [8.5, 1.4 + wave(0.2)]], C.fin);
c.pxAt(f, 5, wave(5 / 33), C.gill);
const out = c.outline();
const [ex, ey] = f.xy(2.2, -1 + wave(2.2 / 33)).map(Math.floor);
out.px(ex, ey, C.eye).px(ex, ey - 1, C.glint);
await saveDraft('dist/sprite-drafts/fish-mainland-eel.json', out.toDraft('fish/mainland-eel', {
  [C.back]: 'back', [C.upper]: 'upper flank', [C.flank]: 'flank', [C.belly]: 'belly, the yellow eel',
  [C.fin]: 'the long fin', [C.finEdge]: "the fin's edge", [C.gill]: 'gill slit', [C.eye]: 'eye', [C.glint]: 'eye glint',
}));
