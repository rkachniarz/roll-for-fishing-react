import sys; sys.path.insert(0, '/tmp/cat/px')
from feat import *

def draw(pleased=False, inhale=False):
  p = Pic(); b = 1 if inhale else 0
  body = blob([(70, 96 - b), (120, 70 - b), (180, 66 - b), (226, 86 - b), (244, 130), (238, 180), (214, 206), (120, 210), (60, 206), (46, 160)])
  tail = cap([(236, 176), (220, 200), (180, 212), (136, 214), (112, 208)] if not pleased else [(236, 176), (220, 200), (180, 212), (136, 214), (116, 204), (112, 196)], 9)
  p.part(body | tail | ell(76, 206, 11, 6) | ell(100, 208, 11, 6), lit=4, dark=12)  # one body: the tail and paws grow out of it
  crease(p, [(228, 182), (214, 198), (190, 204), (160, 206), (130, 205)])  # the tail lies over the belly
  crease(p, [(232, 170), (218, 190), (190, 198), (160, 200), (122, 199)], 'C')  # its lit top
  crease(p, [(88, 204), (88, 210)])
  fur(p, [(150, 80, 9, 1), (176, 78, 8, 1), (200, 90, 7, 1), (130, 92, 8, 1), (160, 100, 6, 1), (214, 112, 6, 1), (226, 140, 5, 1)])
  fur(p, [(200, 170, 8, 1), (180, 186, 7, 1), (222, 160, 6, 1)], 'A')
  p.px([(72, 210), (76, 211), (80, 210), (96, 212), (100, 213), (104, 212)], 'K')  # toes
  tip = 2 if pleased else 0  # an ear flicks back
  earL = poly([(48, 106), (50 - tip, 56 + tip), (86, 86)]); earR = poly([(100, 84), (128, 54), (136, 102)])
  p.part(earL, lit=2, dark=4); p.part(earR, lit=2, dark=4)
  p.fill(poly([(56, 98), (55 - tip, 70 + tip), (78, 88)]), 'P'); p.fill(poly([(108, 88), (124, 66), (128, 98)]), 'P')
  p.px([(60, 86), (62, 82), (114, 82), (118, 78)], 'Q')
  p.cut(poly([(44, 78), (56, 76), (47, 86)]))  # the torn ear
  head = blob([(52, 104), (88, 88), (128, 98), (142, 124), (146, 140), (134, 150), (128, 160), (92, 170), (56, 160), (44, 150), (34, 140), (40, 124)])
  p.part(head, lit=3, dark=8)
  fur(p, [(70, 96, 6, 1), (84, 94, 6, 1), (98, 96, 5, 1)])
  scar(p, 64, 106)
  shut_eye(p, 70, 126, 8, pleased); shut_eye(p, 110, 126, 8, pleased)
  nose(p, 90, 140)
  whisker_fan(p, 82, 145, -1, length=40); whisker_fan(p, 98, 145, 1, length=40)
  brows(p, 64, 119, -1); brows(p, 116, 119, 1)
  p.tufts(every=11)
  return p
if __name__ == '__main__':
  draw().png('/tmp/cat/px/loaf.png'); draw(True).png('/tmp/cat/px/loaf-pleased.png')
