import sys; sys.path.insert(0, '/tmp/cat/px')
from feat import *

def curled(pleased=False, inhale=False):
  p = Pic(); b = 1 if inhale else 0
  body = blob([(40, 150), (60, 108 - b), (110, 86 - b), (170, 84 - b), (214, 100), (236, 130), (236, 170), (214, 204), (140, 212), (70, 208), (36, 186)])
  tail = cap([(40, 190), (70, 210), (130, 214), (176, 208)] + ([(184, 200)] if pleased else []), 9)
  p.part(body | ell(80, 160, 46, 44) | tail, lit=4, dark=12)  # one body: haunch and tail grow out of it
  crease(p, [(120, 150), (124, 166), (120, 182), (110, 196)])  # the haunch's front
  crease(p, [(60, 198), (90, 204), (130, 205), (170, 200)])   # the tail lies along the belly
  crease(p, [(56, 132), (64, 124), (76, 118)], 'C')
  fur(p, [(90, 100, 8, 1), (120, 92, 9, 1), (150, 90, 8, 1), (180, 96, 7, 1), (70, 120, 6, 1), (110, 110, 6, 1)])
  fur(p, [(100, 186, 7, 1), (80, 192, 6, 1)], 'A')
  head = blob([(166, 130), (196, 116), (228, 124), (244, 150), (238, 182), (210, 198), (176, 192), (160, 166)])
  earB = poly([(196, 124), (210, 92 + (3 if pleased else 0)), (226, 124)])
  p.part(earB, lit=2, dark=3); p.fill(poly([(203, 120), (210, 102 + (3 if pleased else 0)), (219, 120)]), 'P')
  p.part(head, lit=3, dark=8)
  earF = poly([(226, 134), (254, 128), (242, 160)])
  p.part(earF, lit=2, dark=3); p.fill(poly([(230, 137), (248, 132), (240, 152)]), 'P'); p.px([(238, 140), (242, 138)], 'Q')
  p.cut(poly([(250, 126), (256, 132), (249, 136)]))  # the torn ear
  scar(p, 212, 132)
  shut_eye(p, 214, 158, 6, pleased)
  # the front leg grows out of the shoulder and lies over the face: one tapering shape with the paw, outlined only
  # where it crosses the head, so at the shoulder it melts into the body
  leg = blob([(128, 132), (150, 140), (176, 156), (198, 166), (212, 170), (216, 178), (210, 186), (196, 186), (172, 180), (150, 170), (132, 158), (122, 144)])
  over = head | earB
  ring = grow(leg) & ~leg
  p.g[ring & over & (p.g != '.')] = 'K'
  p.g[leg] = 'B'
  p.g[leg & ~shift(leg, -4, -4) & over] = 'A'          # its underside, in shadow where it lies on the face
  p.g[leg & ~shift(leg, 2, 2) & (over | (np.arange(S)[None, :] > 150))] = 'C'  # its lit top, fading at the root
  p.g[leg & ~shift(leg, 1, 1) & ~shift(leg, 0, 1) & over] = 'D'
  crease(p, [(150, 168), (166, 177), (182, 183)])     # where the leg lies on the cheek
  p.px([(204, 186), (208, 186), (212, 184)], 'K')       # toes
  whisker_fan(p, 212, 182, 1, n=5, length=36, a0=-10, a1=40)  # from under the paw
  brows(p, 216, 150, 1, n=2, length=8)
  p.tufts(every=11)
  despeckle(p)
  return p

def head_upright(open_eyes, pleased, flick=0):
  h = Pic(); o = 96  # drawn upright at 96..160, turned later
  earL = poly([(o + 8, o + 30), (o + 10 + flick, o + 2), (o + 30, o + 20)]); earR = poly([(o + 34, o + 20), (o + 54, o + 2), (o + 56, o + 30)])
  h.part(earL, lit=2, dark=3); h.part(earR, lit=2, dark=3)
  h.fill(poly([(o + 13, o + 26), (o + 14 + flick, o + 10), (o + 26, o + 21)]), 'P'); h.fill(poly([(o + 38, o + 21), (o + 51, o + 9), (o + 51, o + 27)]), 'P')
  h.cut(poly([(o + 6, o + 10), (o + 14, o + 10), (o + 9, o + 16)]))
  head = blob([(o + 8, o + 30), (o + 32, o + 18), (o + 56, o + 30), (o + 62, o + 44), (o + 50, o + 58), (o + 32, o + 62), (o + 14, o + 58), (o + 2, o + 44)])
  h.part(head, lit=3, dark=7)
  scar(h, o + 16, o + 30)
  if open_eyes and not pleased:
    open_eye(h, o + 21, o + 39, 6); open_eye(h, o + 43, o + 39, 6)
  else:
    shut_eye(h, o + 21, o + 39, 6, pleased); shut_eye(h, o + 43, o + 39, 6, pleased)
  nose(h, o + 32, o + 47)
  whisker_fan(h, o + 26, o + 51, -1, length=30); whisker_fan(h, o + 38, o + 51, 1, length=30)
  brows(h, o + 14, o + 33, -1, n=2, length=8); brows(h, o + 50, o + 33, 1, n=2, length=8)
  return h.g[o - 30:o + 94, o - 30:o + 94]

def paste(p, sub, x0, y0):
  for y in range(sub.shape[0]):
    for x in range(sub.shape[1]):
      if sub[y, x] != '.' and 0 <= y0 + y < S and 0 <= x0 + x < S: p.g[y0 + y, x0 + x] = sub[y, x]

def rolling(pleased=False, inhale=False):
  p = Pic(); b = 1 if inhale else 0
  tail = cap([(22, 168), (8, 186)] + ([(4, 200), (12, 206)] if pleased else [(4, 210)]), 6)
  body = blob([(20, 152), (44, 128 - b), (100, 116 - b), (160, 120 - b), (200, 140), (206, 170), (186, 196), (110, 204), (40, 200), (14, 182)])
  # the paws in the air: toes spread, or curled tight while he's enjoying it (pleased)
  paws = [(42, 96, 13, 9), (146, 110, 12, 8), (170, 112, 12, 8)]
  c = 2 if pleased else 0
  pawm = ell(*paws[0][:2], paws[0][2] - c, paws[0][3] - c) | ell(paws[1][0], paws[1][1] + c, paws[1][2] - c, paws[1][3] - c) | ell(paws[2][0], paws[2][1] + c, paws[2][2] - c, paws[2][3] - c)
  legs = cap([(66, 136), (60, 110), (46, 98)], 10) | cap([(160, 132), (158, 116), (150, 112)], 9) | cap([(180, 138), (182, 120), (174, 114)], 9) | pawm
  p.part(body | legs | tail, lit=4, dark=12)  # one body: legs and tail grow out of it
  crease(p, [(72, 128), (74, 120)]); crease(p, [(166, 128), (166, 120)]); crease(p, [(170, 122), (172, 114)])
  crease(p, [(24, 170), (18, 180)])
  fur(p, [(80, 130, 8, 1), (100, 126, 9, 1), (124, 128, 8, 1), (100, 142, 6, 1), (70, 146, 6, 1), (130, 146, 6, 1)], 'C')
  fur(p, [(80, 186, 8, 1), (130, 188, 7, 1)], 'A')
  for i, (x, y, rx, ry) in enumerate(paws):
    top = y - ry + (c + 1 if i else c + 1) + (c if i else 0)
    gaps = (-3, -1, 1, 3) if pleased else (-6, -2, 2, 6)
    for dx in gaps[1:]:
      p.px([(x + dx - 1, top), (x + dx - 1, top + 1)], 'K')  # the gaps between toes
    if pleased: p.px([(x - 2, top + 2), (x, top + 2), (x + 2, top + 2)], 'Q')  # the pads show as the toes curl
  sub = np.rot90(head_upright(True, pleased), k=-1)  # top of the head to the right, chin to the chest
  paste(p, sub, 184 - 28, 132 - 28)
  p.tufts(every=11)
  return p

def sprawl(pleased=False, inhale=False):
  p = Pic(); b = 1 if inhale else 0
  p.part(cap([(142, 112), (152, 64), (148, 38)], 11), lit=2, dark=5); p.part(ell(148, 32, 12, 9), lit=2, dark=3)
  p.part(cap([(178, 114), (196, 68), (200, 42)], 11), lit=2, dark=5); p.part(ell(201, 36, 12, 9), lit=2, dark=3)
  p.px([(142, 30), (148, 29), (154, 30), (195, 34), (201, 33), (207, 34)], 'K')
  p.part(cap([(146, 232), (150, 256)] if not pleased else [(146, 232), (150, 248), (160, 254)], 6), lit=2, dark=4)
  p.part(cap([(114, 212), (82, 222), (54, 240)], 13), lit=2, dark=6); p.part(ell(46, 244, 14, 10), lit=2, dark=3)
  p.part(cap([(186, 214), (204, 236), (210, 256)], 13), lit=2, dark=6)
  body = blob([(110, 112), (150, 100), (192, 114), (204 + b, 150), (200 + b, 196), (190, 230), (150, 244), (112, 236), (96 - b, 200), (94 - b, 150)])
  p.part(body, lit=4, dark=12)
  fur(p, [(120, 120, 8, 1), (150, 118, 8, 1), (130, 140, 7, 1), (160, 150, 7, 1), (120, 170, 8, 1), (150, 180, 7, 1), (130, 200, 7, 1), (170, 196, 6, 1)])
  # the head from behind: backs of the ears, no face
  t = 3 if pleased else 0
  earL = poly([(92, 76), (92 - t, 46 + t), (114, 62)]); earR = poly([(122, 60), (142, 42), (146, 72)])
  p.part(earL, lit=2, dark=3); p.part(earR, lit=2, dark=3)
  p.cut(poly([(88, 54), (96, 54), (91, 60)]))
  head = blob([(92, 76), (118, 60), (144, 70), (148, 92), (136, 110), (114, 114), (96, 104), (88, 90)])
  p.part(head, lit=3, dark=7)
  fur(p, [(104, 76, 6, 1), (118, 72, 6, 1), (110, 90, 5, 1)])
  scar(p, 100, 88)
  p.tufts(every=11)
  return p

if __name__ == '__main__':
  for name, fn in (('curled', curled), ('rolling', rolling), ('sprawl', sprawl)):
    fn().png(f'/tmp/cat/px/{name}.png'); fn(True).png(f'/tmp/cat/px/{name}-pleased.png')
