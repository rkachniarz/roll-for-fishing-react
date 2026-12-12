# The inn hearth behind the old cat, 256 x 256, after project-files/cat-petting/hearth-research.md: a wide floor-level
# fireplace under a smoke hood, brick jambs, an oak mantle beam, firedogs and logs, a black three-legged pot on a
# saw-toothed trammel from an iron crane, a small pot in the coals, tools on the jamb, worn hearthstones, a rag rug.
# One drawing of materials and form shades, lit two ways: day (ambient, pot over a lively fire) and night (dark room,
# banked embers, pot swung half off). Flames, steam and the glow's breathing are drawn on top by the page.
# Usage: python3 hearth.py outdir
import sys, math
import numpy as np
from PIL import Image, ImageDraw

W = 256
TOP = 16  # drawn this many rows taller and cropped at the top, so the fire and pot sit higher, above the cat
H = 256 + TOP
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

# material ramps, dark to light, as seen in plain daylight
RAMPS = {
  'void':    ['#07060a'],
  'line':    ['#0a080a'],  # the dark outline round the pot, the same by day and night
  'wall':    ['#5a4a3a', '#6e5c48', '#857058', '#9c8668', '#b39d7c'],   # limewashed wattle, smoke-browned
  'timber':  ['#2a1c14', '#3a281c', '#4c3424', '#5e4230', '#70503a'],
  'plaster': ['#3a322c', '#4c423a', '#5e5248', '#706258', '#827468'],   # the hood, sooty
  'soot':    ['#141010', '#1c1616', '#261e1c', '#302624', '#3a2e2a'],
  'brick':   ['#4a2218', '#5e2c1e', '#723826', '#86452e', '#985436'],
  'mortar':  ['#3a2c26', '#4a3a32', '#5a483e', '#6a564a', '#7a6456'],
  'stone':   ['#3e3c3a', '#52504c', '#66625c', '#7a766e', '#8e8a80'],
  'ash':     ['#3a3634', '#4e4a46', '#625c56', '#767068', '#8a847a'],
  'iron':    ['#0c0c10', '#16161c', '#222228', '#303036', '#44444a'],
  'log':     ['#24160e', '#342016', '#462c1c', '#583824', '#6a4630'],
  'logend':  ['#5a3a20', '#6e4a2a', '#825a36', '#966c44', '#aa7e52'],
  'coal':    ['#1a0c08', '#2a120a', '#3a1a0e', '#4a2212', '#5a2a16'],
  'rugA':    ['#3a1414', '#4e1c1a', '#622620', '#763228', '#8a3e30'],   # madder red
  'rugB':    ['#2c2a22', '#3c3a2e', '#4e4a3a', '#605a48', '#726a56'],   # undyed wool
  'rugC':    ['#1e2430', '#28303e', '#343e4e', '#404c5e', '#4e5a6c'],   # woad blue
  'plank':   ['#24180e', '#302014', '#3e2a1a', '#4c3420', '#5a3e28'],
  'copper':  ['#4a2a18', '#6a3c20', '#8a5028', '#aa6834', '#c88444'],
  'clay':    ['#4a3020', '#5e3e2a', '#724c34', '#865c3e', '#9a6c48'],
  'onion':   ['#5a3418', '#764620', '#925a2a', '#ae7036', '#c48a48'],
  'herb':    ['#24301c', '#303e22', '#3e4c2a', '#4c5a32', '#5a683c'],
  'bellows': ['#2a1a12', '#3a2418', '#4c3020', '#5e3c28', '#704a32'],
}
MATS = list(RAMPS)
mat = np.full((H, W), MATS.index('void'), np.int16)
shade = np.full((H, W), 2.0)
nx = np.zeros((H, W)); ny = np.zeros((H, W))  # surface normals for round things (lit by the fire's side at night)

def mask(draw_fn):
  m = Image.new('1', (W, H), 0); draw_fn(ImageDraw.Draw(m)); return np.array(m, bool)
FRONT = np.zeros((H, W), bool); FRONT_ON = [False]
def put(m, name, s=2.0):
  mat[m] = MATS.index(name); shade[m] = s
  FRONT[m] = FRONT_ON[0]
def rect(x0, y0, x1, y1, name, s=2.0):
  if x1 <= x0 or y1 <= y0: return
  put(mask(lambda d: d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=1)), name, s)
def poly(pts, name, s=2.0):
  put(mask(lambda d: d.polygon(pts, fill=1)), name, s)
def line(pts, name, s=2.0, w=1):
  put(mask(lambda d: d.line(pts, fill=1, width=w)), name, s)
def ell(cx, cy, rx, ry, name, s=2.0, round_=False, lit=(-0.6, -0.8)):
  m = mask(lambda d: d.ellipse([cx - rx, cy - ry, cx + rx - 1, cy + ry - 1], fill=1))
  put(m, name, s)
  if round_:
    ys, xs = np.nonzero(m)
    ux = (xs + 0.5 - cx) / rx; uy = (ys + 0.5 - cy) / ry
    nx[ys, xs] = ux; ny[ys, xs] = uy
    shade[ys, xs] = s + 1.6 * np.clip(ux * lit[0] + uy * lit[1], -1, 1)
  return m

def hsh(x, y, k=0):
  """A fixed pseudo-random 0..1 per pixel, for texture without a visible pattern (no randomness: the same every run)."""
  n = (x * 73856093 ^ y * 19349663 ^ k * 83492791) & 0xffffffff
  n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
  return ((n ^ (n >> 16)) % 1000) / 1000

def outline(region, name='line', s=0):
  """A 1 px dark line round a region, outside it."""
  grown = region.copy()
  grown[1:] |= region[:-1]; grown[:-1] |= region[1:]; grown[:, 1:] |= region[:, :-1]; grown[:, :-1] |= region[:, 1:]
  put(grown & ~region, name, s)

OPEN = (44, 0, 256, 104)  # the fireplace opening in the frame: left jamb's inner edge, top (out of frame), right, floor

def bricks(x0, y0, x1, y1, name, s, bw=16, bh=7, lit=1.0, mortar_s=1.4):
  rect(x0, y0, x1, y1, name, s)
  for r, y in enumerate(range(y0, y1, bh)):
    rect(x0, y, x1, y + 1, 'mortar', mortar_s)
    off = (r % 2) * (bw // 2)
    for x in range(x0 + off - bw, x1, bw):
      if x >= x0: rect(x, y, x + 1, min(y + bh, y1), 'mortar', mortar_s)
      rect(max(x + 1, x0), y + 1, min(x + bw, x1), y + 2, name, s + lit)  # each brick lit on its top edge
      for k in range(3):  # a few pits and chips per brick
        px_, py_ = x + 3 + (k * 5 + r * 3) % (bw - 4), y + 3 + (k + r) % (bh - 3)
        if x0 <= px_ < x1 and y0 <= py_ < y1: rect(px_, py_, px_ + 1, py_ + 1, name, s - 0.8)

def hearth(pot_x, steam_day):
  """Close up on the hearth's lower-left corner: the cat's rug lies in front of it. The top and the right side are
  out of frame."""
  mat[:] = MATS.index('void'); shade[:] = 2; nx[:] = 0; ny[:] = 0; FRONT[:] = False
  x_open, _, _, floor = OPEN
  # the left jamb, big bricks, its front face lit from the fire's side
  bricks(0, 0, x_open, floor + 4, 'brick', 2.4)
  rect(x_open - 2, 0, x_open, floor + 4, 'brick', 3.6)
  # the opening: a splayed sooty side wall, then the back wall, both brick
  bricks(x_open, 0, 256, floor, 'soot', 2.0, lit=0.9, mortar_s=1.0)
  poly([(x_open, 0), (x_open + 30, 0), (x_open + 30, floor - 10), (x_open, floor)], 'soot', 2.9)
  for y in range(4, floor - 10, 8):
    line([(x_open + 1, y + 3), (x_open + 29, y + 1)], 'mortar', 1.4)
  rect(x_open + 30, 0, x_open + 31, floor - 10, 'soot', 1.2)
  # the ash floor, a little raised, its front edge a stone kerb
  poly([(x_open, floor), (x_open + 30, floor - 10), (256, floor - 10), (256, floor)], 'ash', 2.6)
  for x in range(x_open + 2, 256, 3):
    y = floor - 8 + (x * 7) % 7
    if mat[y, x] == MATS.index('ash'): shade[y, x] = 3.6 if x % 2 else 1.6
  # the ember bed under where the log lies
  ell(150, floor - 8, 70, 5, 'coal', 2)
  # the firedog at the left, an upright with a knob and a foot; its partner is behind the log
  FRONT_ON[0] = True
  rect(96, 62, 101, floor - 4, 'iron', 2); rect(96, 62, 97, floor - 4, 'iron', 3.5)
  ell(98, 60, 5, 5, 'iron', 2.5, True)
  rect(88, floor - 6, 110, floor - 2, 'iron', 2.2)
  FRONT_ON[0] = False
  # the logs, after the owner's photo (refs/log-reference.jpg): a big split log in front, lumpy, its bark furred grey
  # with ash, a knot, cracks along the grain, a ragged cut end; behind it a charred log, black, its char cracked into
  # blocks that glow at night
  def wob(x, a, b, c):  # a lumpy edge: a few sines, no randomness
    return a * math.sin(x * 0.21 + c) + b * math.sin(x * 0.067 + 2 * c) + 0.8 * math.sin(x * 0.53 + 3 * c)
  # the charred log behind, set at a slant like the photo's
  for x in range(116, 238):
    top = round(66 + (x - 116) * -0.06 + wob(x, 1.0, 1.4, 1.3)); bot = 82
    rect(x, top, x + 1, bot, 'log', 1.4)
    rect(x, top, x + 1, top + 1, 'log', 2.6)
  y = 67
  while y < 81:  # the char's blocks: uneven cracks across and along, a few glowing
    x = 118 + int(hsh(y, 1) * 6)
    while x < 234:
      w = 4 + int(hsh(x, y, 2) * 6)
      yy_ = y + round(1.5 * math.sin(x * 0.15 + y))  # the cracks wander
      if mat[yy_, x] == MATS.index('log'):
        hot = hsh(x, y, 3) < 0.25
        rect(x, yy_, x + w - 1, yy_ + 1, 'coal', 3.6 if hot else 2.0)
        if hsh(x, y, 4) < 0.4: rect(x + w - 1, yy_ - 2 - int(hsh(x, y, 5) * 2), x + w, y + 1, 'coal', 3.6 if hot else 2.0)
      x += w
    y += 3 + int(hsh(y, 9) * 3)
  ell(234, 74, 4, 8, 'ash', 3)  # its burnt-pale end
  for y in range(68, 81, 3): rect(231, y, 237, y + 1, 'coal', 3.6)
  # the front log
  ASH_AT = 1.15  # ash only on the lower part, about half as much as at first (owner)
  front = np.zeros((H, W), bool)
  for x in range(106, 230):
    top = round(79 + wob(x, 1.2, 1.6, 0.4)); bot = round(96 + wob(x, 0.6, 0.9, 2.1) * 0.7)
    front[top:bot, x] = True
  put(front, 'log', 2.2)
  ys, xs = np.nonzero(front)
  for y, x in zip(ys, xs):  # bark in blotches, ash-grey fur over it, thicker on top
    b = math.sin(x * 0.11 + y * 0.9) + 0.8 * math.sin(x * 0.29 - y * 0.6 + 1) + 0.6 * hsh(x // 3, y, 6)
    shade[y, x] = 2.2 + (0.9 if b > 0.9 else -0.8 if b < -0.9 else 0)
    a = math.sin(x * 0.13 + y * 1.1 + 2) + 0.8 * math.sin(x * 0.37 - y * 0.45 + 1) + 0.8 * hsh(x // 2, y, 7) + (y - 91) * 0.22
    if a > ASH_AT:
      mat[y, x] = MATS.index('ash'); shade[y, x] = 3.4 if a > ASH_AT + 0.7 else 2.4
  tops = {x: ys[xs == x].min() for x in set(xs)}
  for x, t in tops.items(): shade[t, x] = 3.6; shade[t + 1, x] = max(shade[t + 1, x], 2.8)  # its top edge catches the light
  for k, (x0, y0, n) in enumerate(((120, 84, 22), (150, 88, 30), (186, 83, 18), (132, 92, 26), (200, 90, 20))):
    for t in range(n):  # cracks along the grain, wandering a pixel
      x = x0 + t; y = y0 + round(math.sin(t * 0.3 + k) * 0.8)
      if front[y, x]: mat[y, x] = MATS.index('log'); shade[y, x] = 0.4
  ell(162, 90, 4, 3, 'log', 0.6)  # the knot, a dark ring with a pale heart
  ell(162, 90, 2, 1, 'log', 3.2)
  # its cut end, ragged, pale wood ringed in char
  end = np.zeros((H, W), bool)
  for y in range(78, 98):
    half = round(6 * math.sqrt(max(0, 1 - ((y - 88) / 10) ** 2)) + wob(y * 3, 0.6, 0.5, 1.7))
    end[y, 106 - half:106 + half] = True
  put(end & ~front | end, 'logend', 2.6)
  outline_ = end.copy(); outline_[:, 1:] |= end[:, :-1]; outline_[:, :-1] |= end[:, 1:]
  put(outline_ & ~end, 'log', 0.6)
  for r, sh in ((4, 2.0), (2, 3.2)):
    m = mask(lambda d: d.ellipse([106 - r, 88 - r * 2, 106 + r - 1, 88 + r * 2 - 1], outline=1))
    put(m & end, 'logend', sh)
  for y in range(81, 96, 4): rect(102 + (y % 3), y, 104 + (y % 3), y + 1, 'log', 0.8)  # checks in the end grain
  # glowing coals tucked under the log's bottom edge and in the ash just behind it
  for i in range(70):
    x = 108 + (i * 37) % 120; y = 95 + (i * 11) % 5
    rect(x, y, x + 2 + i % 2, y + 1 + (i % 3 == 0), 'coal', 4 if i % 3 else 3)
  for i in range(14):
    x = 124 + (i * 41) % 104; rect(x, 68 + i % 2, x + 3, 70 + i % 2, 'coal', 4 if i % 2 else 3)
  # a small pot on three legs in the coals at the left, by the jamb
  FRONT_ON[0] = True
  ell(68, 82, 14, 12, 'iron', 2.5, True); rect(53, 70, 83, 73, 'iron', 3.2)
  for x in (57, 67, 77): rect(x, 90, x + 2, floor - 2, 'iron', 2)
  line([(83, 74), (90, 68)], 'iron', 3, 2)
  # the big pot on its trammel, the crane's arm out of frame above
  rect(pot_x - 2, 0, pot_x + 3, 14, 'iron', 2.5)
  for y in range(2, 14, 4): rect(pot_x - 5, y, pot_x - 2, y + 2, 'iron', 3)  # the trammel's saw teeth
  bail = mask(lambda d: d.arc([pot_x - 30, 12, pot_x + 30, 52], 180, 360, fill=1, width=2))
  put(bail, 'iron', 3)
  body = ell(pot_x, 44, 36, 24, 'iron', 2.2, True)
  rim = mask(lambda d: d.rectangle([pot_x - 31, 20, pot_x + 31, 25], fill=1)); put(rim, 'iron', 3.4)
  rect(pot_x - 31, 20, pot_x + 32, 22, 'iron', 4)
  for x in (pot_x - 24, pot_x - 2, pot_x + 20): rect(x, 66, x + 5, 74, 'iron', 2)
  outline(body | rim)
  line([(pot_x + 18, 20), (pot_x + 34, 0)], 'timber', 3, 3)  # the ladle's handle
  FRONT_ON[0] = False
  # tools on the jamb's face: poker and tongs leaning, the bellows hung on a nail
  line([(14, floor + 22), (24, 10)], 'iron', 3, 2); ell(24, 9, 3, 3, 'iron', 3)
  line([(22, floor + 22), (30, 24)], 'iron', 2.5, 2); line([(25, floor + 22), (33, 24)], 'iron', 2, 2)
  poly([(4, 30), (26, 30), (21, 62), (9, 62)], 'bellows', 2.5); rect(13, 62, 17, 78, 'copper', 3)
  for y in (38, 46, 54): line([(7, y), (23, y)], 'bellows', 1.2)
  rect(13, 24, 17, 30, 'timber', 3)
  # hearthstones in front, worn smooth
  rect(0, floor + 4, 256, floor + 40, 'stone', 2.5)
  rect(0, floor + 4, 256, floor + 6, 'stone', 3.8)
  xs = [0, 52, 118, 176, 236, 256]
  for i in range(len(xs) - 1):
    x0, x1 = xs[i], xs[i + 1]
    rect(x0, floor + 4, x0 + 1, floor + 40, 'mortar', 1)
    rect(x0 + 1, floor + 6, x1, floor + 7, 'stone', 3.2)
  rect(0, floor + 22, 256, floor + 23, 'mortar', 1)
  for i in range(50):
    x = (i * 53) % 250 + 2; y = floor + 7 + (i * 17) % 14
    rect(x, y, x + 1 + i % 2, y + 1, 'ash', 3.5)
  # the rag rug, its corner near the lower left, running off to the right and the bottom
  y0, x0 = floor + 28, 10
  stripes = ['rugA'] * 9 + ['rugB'] * 3 + ['rugA'] * 2 + ['rugC'] * 4 + ['rugA'] * 2 + ['rugB'] * 3
  for y in range(y0, H):
    name = stripes[((y - y0) // 3) % len(stripes)]
    rect(x0, y, 256, y + 1, name, 2.2)
    for x in range(x0, 256):
      if (x + (y // 3) * 4) % 8 == 0: shade[y, x] = 2.9
      elif (x + (y // 3) * 4) % 8 == 4: shade[y, x] = 1.6
  rect(x0, y0, 256, y0 + 1, 'rugA', 3.4)
  for y in range(y0, H, 4): rect(x0 - 4, y, x0, y + 1, 'rugB', 2.5)  # fringe
  return dict(fire=(160, 84), pot=(pot_x, 20))

def light(kind, fire):
  yy, xx = np.mgrid[0:H, 0:W] + 0.5
  fx, fy = fire
  d = np.sqrt(((xx - fx) / 1.25) ** 2 + (yy - fy) ** 2)
  if kind == 'night':
    L = np.clip(1.15 - d / 190, 0, 1) ** 1.6
    # the fire's side of round things catches more, the far side drops
    to_x = (fx - xx) / (d + 1); to_y = (fy - yy) / (d + 1)
    global FACE, DIST
    FACE = nx * to_x + ny * to_y; DIST = d
    L = L * np.clip(1 + 0.9 * FACE, 0.25, 1.8)
    # the opening's inside is lit hot, the hood above is shadowed
    inside = (xx > OPEN[0]) & (yy < OPEN[3])
    L = np.where(inside, np.maximum(L, 0.85 * np.clip(1.25 - d / 140, 0, 1)), L)
    return L
  # day: soft light from a window to the left and above, the fire adds a little
  L = 0.78 + 0.12 * (1 - xx / W)
  L = L + 0.25 * (nx * -0.6 + ny * -0.8)
  inside = (xx > OPEN[0]) & (yy < OPEN[3])
  L = np.where(inside, L - 0.18 + 0.3 * np.clip(1 - d / 100, 0, 1), L)
  return L

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def render(kind, out):
  pot_x = 250 if kind == 'night' else 160
  g = hearth(pot_x, kind == 'day')
  L = light(kind, g['fire'])
  img = np.zeros((H, W, 3))
  dither = np.tile(BAYER, (H // 4, W // 4))
  for mi, name in enumerate(MATS):
    sel = mat == mi
    if not sel.any(): continue
    ramp = np.array([hexrgb(h) for h in RAMPS[name]])
    n = len(ramp)
    if kind == 'day':
      v = shade[sel] + (L[sel] - 0.8) * 3
      tint = np.array([1.0, 0.98, 0.94]); amb = 1.0
    else:
      Ls = L[sel] * (0.5 if name == 'log' else 1)  # the logs stand dark against the embers, as in the photo
      v = shade[sel] * 0.6 + Ls * 3.2 - 1.2
      tint = None
    v = np.floor(v + 0.5).clip(0, n - 1).astype(int)
    col = ramp[v]
    if name == 'line':
      img[sel] = ramp[0]; continue
    if kind == 'night':
      lv = np.floor(Ls * 4 + dither[sel] * 0.9) / 4  # light in four steps, dithered at the edges
      warm = np.array([1.25, 0.62, 0.42]); cold = np.array([0.22, 0.2, 0.32])
      col = col * (cold[None] + lv[:, None] * warm[None])
      if name == 'iron':  # black iron stays a silhouette, rimmed in orange on the fire's side
        f = FACE[sel]; near = DIST[sel] < 120; s3 = shade[sel] >= 3
        flat = f == 0; close = DIST[sel] < 70
        rim = (near & (f > 0.75)) | (flat & s3 & close)
        warm2 = (near & (f > 0.35)) | (flat & close)
        col = np.where(rim[:, None], hexrgb('#b04418'), np.where(warm2[:, None], hexrgb('#4a1a10'),
              np.where(s3[:, None], hexrgb('#22171a'), hexrgb('#110b0f'))))
    else:
      col = col * tint[None]
    img[sel] = col
  # night: the coals glow, the flame-lit lip of the hearth floor
  if kind == 'night':
    c = mat == MATS.index('coal')
    hot = c & (shade >= 3.5)
    img[c] = hexrgb('#7a2410'); img[hot] = hexrgb('#e0601c')
    ys, xs = np.nonzero(hot)
    for y, x in zip(ys, xs):
      if (x * 3 + y) % 5 == 0: img[y, x] = hexrgb('#ffb04a')
  else:
    c = mat == MATS.index('coal')
    hot = c & (shade >= 3.5)
    img[hot] = hexrgb('#c4501c')
  rgb = img.clip(0, 255).astype(np.uint8)[TOP:]
  Image.fromarray(rgb).save(out)
  rgba = np.dstack([rgb, (FRONT[TOP:] * 255).astype(np.uint8)])
  Image.fromarray(rgba, 'RGBA').save(out.replace('.png', '-front.png'))
  return g

if __name__ == '__main__':
  outdir = sys.argv[1]
  for kind in ('day', 'night'):
    g = render(kind, f'{outdir}/hearth-{kind}.png')
    print(kind, g)
