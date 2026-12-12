import sys; sys.path.insert(0, '/tmp/cat/px')
from kit import *

def shut_eye(p, cx, y, w=7, squeeze=False):
  # a sleepy curve: the lid line dips in the middle, with a lit lash line above
  for dx in range(-w, w + 1):
    dy = 0 if abs(dx) > w - 2 else 1 if abs(dx) > w - 5 else 2
    p.g[y + dy, cx + dx] = 'K'
    if squeeze: p.g[y + dy + 1, cx + dx] = 'K'
  for dx in range(-w + 1, w):
    if abs(dx) % 3 == 1: p.g[y + (0 if abs(dx) > w - 2 else 1 if abs(dx) > w - 5 else 2) - 1, cx + dx] = 'D'

def open_eye(p, cx, cy, w=6):
  # heavy-lidded yellow eye: the top third under a dark lid, a slit pupil, a glint
  for dy in range(-2, 4):
    half = [w - 2, w, w, w - 1, w - 2, w - 4][dy + 2]
    for dx in range(-half, half + 1):
      p.g[cy + dy, cx + dx] = 'K' if dy in (-2, 3) or abs(dx) == half else 'Y'
  for dx in range(-w, w + 1): p.g[cy - 1, cx + dx] = 'K'  # the heavy lid
  for dx in range(-w + 1, w): p.g[cy - 2, cx + dx] = 'C' if dx % 2 else 'B'
  for dy in range(0, 3): p.g[cy + dy, cx] = 'K'
  p.g[cy, cx + 2] = 'Z'

def nose(p, x, y):
  p.px([(x - 2, y), (x - 1, y), (x, y), (x + 1, y), (x + 2, y), (x - 1, y + 1), (x, y + 1), (x + 1, y + 1), (x, y + 2)], 'N')
  p.px([(x - 1, y), (x, y)], 'Q')
  p.px([(x, y + 3), (x, y + 4), (x - 1, y + 5), (x - 2, y + 5), (x - 3, y + 4), (x + 1, y + 5), (x + 2, y + 5), (x + 3, y + 4)], 'K')

def whiskers(p, x, y, side, n=3):
  for i in range(n):
    pts = [(x + side * k, y + i * 3 - 3 + (k * (i - 1)) // 9) for k in range(0, 22)]
    p.px([q for j, q in enumerate(pts) if j % 1 == 0], 'E')

def fur(p, strokes, c='C'):
  for (x, y, n, d) in strokes:  # a short curved stroke of n pixels, going right (d=1) or left (d=-1)
    for k in range(n):
      yy = y + (k * k) // (n * 2 + 1)
      if p.g[yy, x + d * k] in 'ABC': p.g[yy, x + d * k] = c

def scar(p, cx, cy):
  p.fill(ell(cx, cy, 5, 3), 'S'); p.px([(cx - 2, cy - 1), (cx + 1, cy)], 'Q')

def crease(p, pts, c='K'):
  for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n + 1):
      x = round(x0 + (x1 - x0) * k / n); y = round(y0 + (y1 - y0) * k / n)
      if p.g[y, x] != '.': p.g[y, x] = c

def whisker_fan(p, x, y, side, n=6, length=34, a0=-18, a1=32, droop=0.012):
  # long fine whiskers fanning from the muzzle, as on rk's photo of the old cat: white, many, drooping a little
  # towards their tips, the outer third fading (thin hairs catch less light)
  import math
  for i in range(n):
    a = math.radians(a0 + (a1 - a0) * i / max(1, n - 1))
    L = length - (abs(i - n / 2) * 2)
    for k in range(2, int(L)):
      xx = round(x + side * k * math.cos(a)); yy = round(y + k * math.sin(a) + droop * k * k)
      if 0 <= xx < S and 0 <= yy < S:
        c = 'W' if (k < L * 0.65 and i % 2 == 0) else 'E' if k < L * 0.8 else 'D'
        p.g[yy, xx] = c

def brows(p, x, y, side, n=3, length=10):
  # the eyebrow whiskers, a few short ones springing up and out above the eye
  import math
  for i in range(n):
    a = math.radians(-70 + i * 18)
    for k in range(2, length - i * 2):
      xx = round(x + side * (i * 2 + k * math.cos(a))); yy = round(y + k * math.sin(a))
      if 0 <= xx < S and 0 <= yy < S: p.g[yy, xx] = 'E' if k < length * 0.6 else 'D'
