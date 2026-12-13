import sys; sys.path.insert(0, '/tmp/cat/px')
from feat import *
from scipy import ndimage
from PIL import Image

def silhouette(width=246, cx=128, cy=146, ang=134):
  im = Image.open('/tmp/cat/side/out/side.png').rotate(ang, expand=True, resample=Image.BICUBIC)
  im = im.crop(im.getbbox())
  W, H = im.size; s = width / W
  a = np.asarray(im.split()[3].resize((round(W * s), round(H * s)), Image.BOX)) >= 128
  st = ndimage.generate_binary_structure(2, 1)
  a = ndimage.binary_closing(ndimage.binary_opening(a, st, 1), st, 2)
  a = ndimage.binary_fill_holes(a)
  m = np.zeros((S, S), bool)
  h, w = a.shape; ox, oy = cx - w // 2, cy - h // 2
  for y in range(h):
    for x in range(w):
      if a[y, x] and 0 <= y + oy < S and 0 <= x + ox < S: m[y + oy, x + ox] = True
  # pixel-art clean-up: no lone pixels or one-pixel notches on the edge
  for _ in range(2):
    n = sum(shift(m, dx, dy).astype(int) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    m = (m & (n >= 2)) | (~m & (n >= 3))
  return m

if __name__ == '__main__':
  p = Pic(); m = silhouette(); p.part(m, lit=4, dark=12)
  im = p.png('/tmp/cat/px/side-base.png')
  from PIL import ImageDraw
  big = Image.open('/tmp/cat/px/side-base.png'); d = ImageDraw.Draw(big)
  for i in range(0, 256, 16):
    d.line([(i * 3, 0), (i * 3, 767)], fill=(150, 150, 60) if i % 64 == 0 else (80, 60, 40))
    d.line([(0, i * 3), (767, i * 3)], fill=(150, 150, 60) if i % 64 == 0 else (80, 60, 40))
  big.save('/tmp/cat/px/side-grid.png')

def crease(p, pts, c='K'):  # a fold line inside the one body: shadow side only
  for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n + 1):
      x = round(x0 + (x1 - x0) * k / n); y = round(y0 + (y1 - y0) * k / n)
      if p.g[y, x] != '.': p.g[y, x] = c

def side(pleased=False, inhale=False):
  p = Pic()
  m = silhouette()
  t = 3 if pleased else 0
  earA = poly([(14, 122), (20 - t, 96 + t), (38, 114)]); earB = poly([(34, 112), (46, 94), (56, 114)])
  m = m | earA | earB | ell(30, 132, 24, 22)  # a rounder head than the photo gives at this size
  if inhale:
    up = shift(m, 0, -1); cols = np.zeros_like(m); cols[:, 60:180] = True; m = m | (up & cols)
  m = m & ~poly([(12, 104), (20 - t, 100 + t), (16, 110)])  # the torn ear
  p.part(m, lit=4, dark=12)
  # inside the ears, the near one lit by the fire
  p.fill(poly([(20, 118), (22 - t, 104 + t), (33, 115)]), 'P'); p.px([(24, 112), (26, 110)], 'Q')
  p.fill(poly([(39, 112), (46, 101), (51, 113)]), 'P')
  # where the parts fold into each other: short lines on the shadow side only, the body stays one piece
  crease(p, [(56, 150), (64, 160), (70, 172)])           # the jaw into the chest
  crease(p, [(84, 166), (88, 176), (92, 186)])           # the front leg off the belly
  crease(p, [(170, 124), (178, 136), (184, 150), (188, 164)])  # the thigh
  crease(p, [(196, 136), (206, 135), (214, 133)])        # under the tail's root
  # the light catches the top of the thigh and shoulder
  crease(p, [(168, 120), (176, 116), (186, 116)], 'C')
  crease(p, [(60, 112), (72, 106), (86, 104)], 'C')
  fur(p, [(100, 102, 9, 1), (126, 96, 9, 1), (150, 100, 8, 1), (112, 116, 7, 1), (140, 112, 7, 1), (90, 120, 6, 1), (160, 118, 6, 1), (124, 130, 6, 1)])
  fur(p, [(110, 160, 8, 1), (140, 158, 7, 1), (100, 150, 6, 1)], 'A')
  # toes
  p.px([(74, 197), (79, 198), (84, 197), (194, 193), (199, 194)], 'K')
  scar(p, 40, 124)
  shut_eye(p, 24, 132, 6, pleased)
  p.px([(8, 138), (9, 138), (10, 138), (9, 139), (10, 139)], 'N'); p.px([(9, 138)], 'Q')
  p.px([(11, 141), (12, 142), (13, 143), (14, 143)], 'K')
  whisker_fan(p, 16, 145, -1, n=6, length=34, a0=-10, a1=60)  # the near side, forward and down
  brows(p, 22, 125, -1, n=2, length=8)
  p.tufts(every=11)
  return p
