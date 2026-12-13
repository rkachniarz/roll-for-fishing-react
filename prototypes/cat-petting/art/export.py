import sys, json; sys.path.insert(0, '/tmp/cat/px')
import numpy as np
from loaf import draw as loaf
from others import curled, rolling
from side import side
from kit import PAL
def rle(r):
  out = []; i = 0
  while i < len(r):
    j = i
    while j < len(r) and r[j] == r[i]: j += 1
    out.append(f'{j - i}{r[i]}' if j - i > 1 else r[i]); i = j
  return ''.join(out)
res = {}
for name, fn in (('curled', curled), ('loaf', loaf), ('rolling', rolling), ('side', side)):
  base = fn().g
  d = {'rows': [rle(''.join(r)) for r in base]}
  for k, pl, inh in (('pleased', True, False), ('in', False, True), ('pleasedIn', True, True)):
    g = fn(pl, inh).g
    ys, xs = np.nonzero(g != base)
    d[k] = ''.join(f'{x},{y},{g[y, x]};' for y, x in zip(ys, xs))
  res[name] = d
json.dump({'palette': PAL, 'poses': res}, open('/tmp/cat/px/cat-poses.json', 'w'), separators=(',', ':'))
print(len(json.dumps(res, separators=(',', ':'))))
