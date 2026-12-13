# A small pixel-art kit: parts as masks, drawn back to front with cel shading and a 1 px outline.
import numpy as np
from PIL import Image, ImageDraw
S = 256
PAL = {'K': '#0f1015', 'A': '#1a1b22', 'B': '#272934', 'C': '#3a3d4b', 'D': '#5d6170', 'E': '#8f939c',
       'Y': '#c9a12a', 'Z': '#e6cf6b', 'P': '#4a2e34', 'Q': '#6a4048', 'S': '#4d3f44', 'N': '#3a2a2e', 'W': '#b8b6b0'}

def mask(draw_fn):
  im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); draw_fn(d); return np.asarray(im) > 127

def ell(cx, cy, rx, ry):
  return mask(lambda d: d.ellipse([cx - rx, cy - ry, cx + rx - 1, cy + ry - 1], fill=255))
def poly(pts):
  return mask(lambda d: d.polygon([tuple(p) for p in pts], fill=255))
def cap(pts, r):
  def f(d):
    for (a, b), (c, e) in zip(pts, pts[1:]): d.line([a, b, c, e], fill=255, width=int(2 * r))
    for x, y in pts: d.ellipse([x - r, y - r, x + r - 1, y + r - 1], fill=255)
  return mask(f)
def blob(pts):  # a smooth closed shape through points (Catmull-Rom), for bodies
  P = np.array(pts, float); n = len(P); out = []
  for i in range(n):
    p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
    for t in np.linspace(0, 1, 12, endpoint=False):
      t2, t3 = t * t, t * t * t
      out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
  return poly([tuple(p) for p in out])

def shift(m, dx, dy):
  o = np.zeros_like(m)
  ys, xs = slice(max(dy, 0), S + min(dy, 0)), slice(max(dx, 0), S + min(dx, 0))
  ys0, xs0 = slice(max(-dy, 0), S + min(-dy, 0)), slice(max(-dx, 0), S + min(-dx, 0))
  o[ys, xs] = m[ys0, xs0]; return o

def grow(m):
  return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)

class Pic:
  def __init__(self):
    self.g = np.full((S, S), '.', dtype='<U1')
  def part(self, m, base='B', light='C', rim='D', shade='A', lit=3, dark=6, outline=True):
    if outline:
      self.g[grow(m) & ~m] = 'K'
    self.g[m] = base
    if shade: self.g[m & ~shift(m, -dark, -dark)] = shade
    if light: self.g[m & ~shift(m, lit, lit)] = light
    if rim: self.g[m & ~shift(m, 1, 1) & ~shift(m, 0, 1)] = rim
  def fill(self, m, c):
    self.g[m] = c
  def px(self, pts, c):
    for x, y in pts: self.g[y, x] = c
  def line(self, pts, c):
    m = mask(lambda d: d.line([tuple(p) for p in pts], fill=255, width=1)); self.g[m] = c
  def cut(self, m):  # take pixels away (a torn ear), outline the wound
    self.g[m] = '.'
    edge = grow(m) & ~m & (self.g != '.')
    self.g[edge] = 'K'
  def tufts(self, every=9, seed=0):  # scruffy fur: little notches on the outline, from positions, never random
    g = self.g
    for y in range(1, S - 1):
      for x in range(1, S - 1):
        if g[y, x] == 'K' and g[y - 1, x] == '.' and ((x * 7 + y * 13 + seed) % every == 0):
          g[y - 1, x] = 'K'
  def png(self, path, z=3, bg=None):
    im = Image.new('RGB', (S, S), (106, 36, 28)) if bg is None else bg.copy()
    p = im.load()
    for y in range(S):
      for x in range(S):
        c = self.g[y, x]
        if c != '.':
          h = PAL[c].lstrip('#'); p[x, y] = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    im.resize((S * z, S * z), Image.NEAREST).save(path); return im

def despeckle(p):  # no lone pixels floating off the outline
  m = p.g != '.'
  n = sum(shift(m, dx, dy).astype(int) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
  p.g[m & (n == 0)] = '.'
  from scipy import ndimage
  lab, cnt = ndimage.label(p.g != '.')
  for i in range(1, cnt + 1):
    if (lab == i).sum() < 12: p.g[lab == i] = '.'
