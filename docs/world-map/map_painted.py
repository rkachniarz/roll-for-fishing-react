# Paints the wider world map of Roll for Fishing as a fantasy map: relief shading, inked mountains and hills,
# trees, ripple-lined coasts, a parchment page. The geography (every coast, river, road and place) is read from the
# sketch, map.py beside this file, so a correction there carries over here; this script only paints it.
#   python3 -I map_painted.py <out-dir> [lake|world]   -> lake-lands-painted.png, world-painted.png (about 2 min each)
# Needs numpy, Pillow, and Node with Playwright (for the lettering); fonts/ holds IM Fell English (OFL).
# Coordinates in km: x east, y south, the inn at (0, 0).
import math, random, sys, os, base64, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[2] if len(sys.argv) > 2 else None

# ---- the sketch's geography: run map.py up to where it starts drawing ----
_src = open(os.path.join(HERE, 'map.py'), encoding='utf-8').read().split('# ---------- the lands round the lake')[0]
_argv = sys.argv; sys.argv = [_argv[0], OUT]; G = {'__name__': 'sketch'}; exec(_src, G); sys.argv = _argv
LAKE, COAST, CITY, FERRSTAD = G['LAKE'], G['COAST'], G['CITY'], G['FERRSTAD']
KOLRA, KOLRA_TRIBS, CITY_ARM, DELTA_ARMS, DELTA, FORK = G['KOLRA'], G['KOLRA_TRIBS'], G['CITY_ARM'], G['DELTA_ARMS'], G['DELTA'], G['FORK']
CASSALAN, road_x, cass_x, TUNNELS, CAVES = G['CASSALAN'], G['road_x'], G['cass_x'], G['TUNNELS'], G['CAVES']
NORTH_ROAD, SOUTH_ROAD, SEA_ROAD, STRIP, IRON = G['NORTH_ROAD'], G['SOUTH_ROAD'], G['SEA_ROAD'], G['STRIP'], G['IRON']
FOREST_OUT, FOREST_IN, HEART, RIVER_MOUTH_S = G['FOREST_OUT'], G['FOREST_IN'], G['HEART'], G['RIVER_MOUTH_S']
# drawn further down in map.py, copied as they stand there
ROUGE = [(53.5,-40),(57,-40),(57,30),(66,60),(60,92),(44,112),(38,106),(54,86),(60,62),(53.5,32)]
FORTS = [(-298,-60),(-303,-25),(-300,0),(-296,40),(-302,80),(-299,120),(-300,160)]
SOUTH_WALL = [(-60,160),(-120,168),(-180,172),(-240,176),(-300,182)]
OLD_ROAD_W = [(0,0),(-100,2),(-200,-2),(-300,0),(-420,-4),(-560,6),(-640,0)]
OLD_ROAD_LAKE = [(0,0),(6,0.3),(13,0),(20,1),(28,2.5),(36,6),(42,11)]
PILGRIMS = [(-470,30),(-380,30),(-300,20),(-200,22),(-100,15),(-20,6)]
PONDS = [(-12,-14,1.6),(-20,-6,1.2),(-28,8,2),(-8,26,1.3),(-24,22,1.5),(-34,-12,1.1),(-16,40,1.4),(6,32,1),(-38,26,1),(-30,-24,1.3)]

INK = (59, 42, 26); GUESS = '#a0452a'
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

# ---------------- geometry helpers ----------------
def catmull(pts, n=6, closed=False):
    """Smooth a polyline through its points."""
    P = list(pts); out = []
    m = len(P)
    if m < 3: return P
    rng = range(m) if closed else range(m-1)
    for i in rng:
        a = P[i-1] if (closed or i > 0) else P[0]; b = P[i]; c = P[(i+1) % m]; d = P[(i+2) % m] if (closed or i+2 < m) else P[-1]
        for k in range(n):
            t = k/n; t2, t3 = t*t, t*t*t
            out.append(tuple(.5*((2*b[j]) + (-a[j]+c[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t2 + (-a[j]+3*b[j]-3*c[j]+d[j])*t3) for j in (0, 1)))
    if not closed: out.append(P[-1])
    return out

def fractal(pts, amp, depth, seed, closed=False, ampf=None):
    """Midpoint displacement: a coast or shore with the ragged detail of a real one. ampf(x, y) scales it locally."""
    rr = random.Random(seed); P = list(pts) + ([pts[0]] if closed else [])
    for lv in range(depth):
        Q = [P[0]]
        for (ax, ay), (bx, by) in zip(P, P[1:]):
            mx, my = (ax+bx)/2, (ay+by)/2; L = math.hypot(bx-ax, by-ay)
            nx, ny = (-(by-ay)/L, (bx-ax)/L) if L else (0, 0)
            k = amp * (ampf(mx, my) if ampf else 1) * min(1, L/6) * rr.uniform(-1, 1) * (.55**lv)
            Q += [(mx+nx*k, my+ny*k), (bx, by)]
        P = Q
    return P[:-1] if closed else P

def seg_dist(X, Y, pts):
    d = np.full(X.shape, 1e12, dtype=np.float32)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        dx, dy = bx-ax, by-ay; L2 = dx*dx+dy*dy or 1e-9
        t = np.clip(((X-ax)*dx + (Y-ay)*dy)/L2, 0, 1)
        np.minimum(d, (X-ax-t*dx)**2 + (Y-ay-t*dy)**2, out=d)
    return np.sqrt(d)

def hashn(ix, iy, seed):
    v = np.sin(ix*127.1 + iy*311.7 + seed*74.7) * 43758.5453
    return v - np.floor(v)

def vnoise(X, Y, f, seed):
    x, y = X*f + seed*13.7, Y*f - seed*7.3
    ix, iy = np.floor(x), np.floor(y); fx, fy = x-ix, y-iy
    u, v = fx*fx*fx*(fx*(fx*6-15)+10), fy*fy*fy*(fy*(fy*6-15)+10)
    a, b, c, d = hashn(ix, iy, seed), hashn(ix+1, iy, seed), hashn(ix, iy+1, seed), hashn(ix+1, iy+1, seed)
    return (a + (b-a)*u) * (1-v) + (c + (d-c)*u) * v

def fbm(X, Y, f, oct, seed, gain=.5):
    s, a, n = 0, 1, 0
    for k in range(oct):
        c, si = math.cos(k*.83+.4), math.sin(k*.83+.4)   # each octave turned, so the lattice never shows
        s = s + a*vnoise(X*c - Y*si, X*si + Y*c, f*2**k, seed+k*31); n += a; a *= gain
    return s/n

def ridged(X, Y, f, oct, seed):
    s, a, n = 0, 1, 0
    for k in range(oct):
        c, si = math.cos(k*.83+.4), math.sin(k*.83+.4)
        s = s + a*(1-np.abs(2*vnoise(X*c - Y*si, X*si + Y*c, f*2**k, seed+k*17)-1))**2; n += a; a *= .5
    return s/n

def smooth01(x): x = np.clip(x, 0, 1); return x*x*(3-2*x)

# ---------------- the shared geography, painted ----------------
def coast_amp(x, y):   # the strip between lake and sea is a few km wide: keep its shore calm
    return .25 if -20 < y < 40 else 1.0
COAST_F = fractal(catmull(COAST, 4), 2.2, 5, 41, ampf=coast_amp)
SEA_F = COAST_F + [(400, 260), (400, -400), (COAST_F[0][0], -400)]
LAKE_S = catmull(LAKE, 4, closed=True)          # the owner's in-game outline, only smoothed
LAKE_F = fractal(LAKE_S, .35, 3, 5, closed=True)

def bend(pts, amp, per, seed, n=3):
    """A river's small wiggles on top of its drawn course."""
    rr = random.Random(seed); P = catmull(pts, n); out = []; acc = 0; ph = rr.uniform(0, 6)
    for i, (x, y) in enumerate(P):
        if i: acc += math.hypot(x-P[i-1][0], y-P[i-1][1])
        a, b = P[max(0, i-1)], P[min(len(P)-1, i+1)]; L = math.hypot(b[0]-a[0], b[1]-a[1]) or 1
        nx, ny = -(b[1]-a[1])/L, (b[0]-a[0])/L; w = amp*math.sin(acc/per*6.283 + ph) * min(1, i/4, (len(P)-1-i)/4)
        out.append((x+nx*w, y+ny*w))
    return out
def _soft(p):
    """The sketch's meanders without their kinks: average away the per-point jitter, keep the loops and both ends."""
    q = list(p)
    for _ in range(3):
        q = [q[0]] + [((q[i-1][0]+q[i][0]+q[i+1][0])/3, (q[i-1][1]+q[i][1]+q[i+1][1])/3) for i in range(1, len(q)-1)] + [q[-1]]
    return catmull(q, 3)
KOLRA_P = _soft(KOLRA); TRIBS_P = [_soft(t) for t in KOLRA_TRIBS]
CASS_P = catmull(CASSALAN[:1] + CASSALAN[1::2] + CASSALAN[-1:], 4)
ARMS_P = [_soft(a) for a in DELTA_ARMS] + [catmull(CITY_ARM, 4)]

# Kolradia's lakes (rk: Kashubia: lakes aplenty, none over a fifth of Our Lake): long glacial ribbons, mostly N-S
def make_lakes():
    rr = random.Random(77); out = []
    near = [KOLRA_P, NORTH_ROAD, OLD_ROAD_W] + TRIBS_P
    def ok(x, y, r):
        if x < -292 or x > 48 or y > 112: return False
        if -30 < x < 62 and -60 < y < 40: return False        # the lake, the forest, the town
        if -8 < x < 62 and 30 <= y < 115: return False        # the Cassalan hills
        if math.hypot(x-50, y+85) < 30: return False          # the City and the delta
        if math.hypot(x, y) < 30: return False                # the farm rings
        for (lx, ly, lr) in out:
            if math.hypot(x-lx, y-ly) < r+lr+3: return False
        for line in near:
            for (px, py) in line[::2]:
                if abs(px-x) < r+3 and abs(py-y) < r+3: return False
        return True
    for _ in range(4000):
        if len(out) >= 70: break
        x, y = rr.uniform(-292, 48), rr.uniform(-198, 112)
        north = y < -20
        if not north and rr.random() < .55: continue
        r = rr.uniform(1.2, 6.5 if north else 4)
        if ok(x, y, r): out.append((x, y, r))
    shapes = []
    for i, (x, y, r) in enumerate(out):
        lr = random.Random(500+i); a = math.radians(lr.uniform(-35, 35) + 90); el = lr.uniform(.25, .6)
        pts = []
        for k in range(14):
            t = k/14*6.283; rx, ry = r*(1+lr.uniform(-.25, .25)), r*el*(1+lr.uniform(-.3, .3))
            pts.append((x + rx*math.cos(t)*math.cos(a) - ry*math.sin(t)*math.sin(a), y + rx*math.cos(t)*math.sin(a) + ry*math.sin(t)*math.cos(a)))
        shapes.append(fractal(catmull(pts, 3, True), .25, 2, 900+i, closed=True))
    for (cx, cy, rad) in PONDS:   # the lake district's ponds, where the sketch has them
        pr = random.Random(int(cx*7+cy*13))
        pts = [(cx + rad*(1+pr.uniform(-.25, .25))*math.cos(t), cy + rad*.8*(1+pr.uniform(-.25, .25))*math.sin(t)) for t in [k/10*6.283 for k in range(10)]]
        shapes.append(catmull(pts, 3, True))
    return shapes
LAKES = make_lakes()
# the forest's rings, with the ragged edges of real woods (the sketch's outlines are the skeleton)
FOREST_OUT_F = fractal(catmull(FOREST_OUT, 3, True), 2.2, 4, 61, closed=True, ampf=lambda x, y: .3 if x > 57 else 1)
FOREST_IN_F = fractal(catmull(FOREST_IN, 3, True), 1.6, 4, 62, closed=True)
HEART_F = fractal(catmull(HEART, 4, True), 1.0, 3, 63, closed=True)

# Mountain ranges: (line, half-width km, height); heights are 0..1, a peak glyph from about .5
RANGES = [
    (IRON + [(130,128),(160,140),(200,150)], 10, .95),
    ([(-90,146),(-40,141),(0,139),(40,135),(80,131),(110,139),(160,151),(200,160)], 11, .85),
    ([(-90,135),(-75,150)] + SOUTH_WALL, 10, .95),
    ([(-80,190),(-160,195),(-240,198),(-310,198),(-345,190)], 12, .85),
]
# mountains along the Cassalan (the sketch's two rows), broken into staggered ridges
RANGES += [(r, 3.4, .66) for r in (
    [(-6,37),(-3,46),(-7,55)], [(-1,61),(-5,71),(-2,80)], [(-9,85),(-4,95),(-7,104)], [(2,99),(6,109)],
    [(40,37),(44,45),(41,54)], [(46,59),(42,69),(47,77)], [(39,83),(44,93),(42,103)], [(50,90),(53,99)])]
BARRIER = [(-345,192),(-300,184),(-240,178),(-180,174),(-120,170),(-60,160),(-30,130),(0,124),(30,120),(55,116),(80,114),(105,121),(130,129),(200,150)]
ARM_CLUSTERS = [(150,5),(130,3),(100,4),(62,3),(24,2),(-42,4),(-82,3),(-112,4),(-135,2),(-180,3)]

def terrain(X, Y):
    """Height 0..1 everywhere, from the shared geography: ranges, the sparse northward arm, the hills round the Cassalan."""
    h = .06 + .07*fbm(X, Y, 1/55, 4, 3)
    h += .2*smooth01((-Y+20)/40) * (fbm(X, Y, 1/12, 4, 9)**1.8) * (X > -300)        # Kashubian moraine hills, north
    h *= np.where(X < -300, .55, 1)                                                     # the steppe is flat
    h += .2*smooth01((fbm(X, Y, 1/45, 3, 55)-.56)/.14) * smooth01((-320-X)/20)           # but rolls here and there
    rid = ridged(X, Y, 1/9, 4, 21)
    swell = .5 + .75*fbm(X, Y, 1/26, 3, 77)       # crests and saddles along each range
    for line, w, a in RANGES:
        d = seg_dist(X, Y, line); h += a*np.exp(-(d/w)**2) * (.45 + .5*rid) * swell
    # the arm: valleys and long flats, mountains in clusters, on the line of the forts
    ax = -300 + 6*np.sin(Y/37)
    clus = sum(n/5*np.exp(-((Y-yc)/(5+2*n))**2) for yc, n in ARM_CLUSTERS)
    h += 1.25*np.clip(clus, 0, 1.1) * np.exp(-((X-ax)/13)**2) * (.5 + .6*rid)
    h += .07*np.exp(-((X-ax)/22)**2) * (Y < 190)
    # behind the barrier: the dwarves' mountain country, all the way south
    edge = np.interp(X, [x for x, _ in BARRIER], [y for _, y in BARRIER])
    h += .55*smooth01((Y-edge-8)/22) * smooth01((X+350)/15) * (.55 + .5*rid)
    # Eisernberg, Ferrstad's mountain
    h += 1.0*np.exp(-((X-FERRSTAD[0])**2 + (Y-FERRSTAD[1]-1)**2)/8**2)
    # hilly land round the Cassalan and south of the lake, down to the mountains
    hz = smooth01((Y-26)/14) * smooth01((X+26)/14) * smooth01((95-X)/20)
    h += hz * (.13 + .2*ridged(X, Y, 1/7, 3, 5))
    # the crushed mountains: a broken ridge along the strip; gentler land at its north end
    d = seg_dist(X, Y, [(55.5,-30),(55.5,-8),(55.5,30),(61,58)])
    h += .34*np.exp(-(d/2.4)**2) * (.4 + .8*vnoise(X, Y, 1.1, 2))
    # the cliff forests: high ground falling to the sea
    d = seg_dist(X, Y, [(59,-58),(60,-40),(59.5,-24),(58.5,-10)])
    h += .2*np.exp(-(d/4)**2)
    # river valleys
    d = seg_dist(X, Y, CASS_P); h = h*(1 - .7*np.exp(-(d/2.4)**2))
    d = seg_dist(X, Y, KOLRA_P); h = h*(1 - .6*np.exp(-(d/7)**2))
    return h

# ---------------- the painter ----------------
class Painter:
    def __init__(s, x0, y0, x1, y1, scale, tres, glyph):
        s.x0, s.y0, s.x1, s.y1, s.scale = x0, y0, x1, y1, scale
        s.W, s.H = int(round((x1-x0)*scale)), int(round((y1-y0)*scale)); s.tres = tres; s.g = glyph
        s.svg = []
    def P(s, x, y): return ((x-s.x0)*s.scale, (y-s.y0)*s.scale)
    def grid(s, res):
        w, h = int((s.x1-s.x0)*res), int((s.y1-s.y0)*res)
        xs = (s.x0 + (np.arange(w)+.5)/res).astype(np.float64); ys = (s.y0 + (np.arange(h)+.5)/res).astype(np.float64)
        return np.meshgrid(xs, ys)
    def up(s, a):
        return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((s.W, s.H), Image.BILINEAR))
    def mask(s, polys, ss=2):
        im = Image.new('L', (s.W*ss, s.H*ss), 0); d = ImageDraw.Draw(im)
        for pts in polys: d.polygon([(X*ss, Y*ss) for X, Y in (s.P(*p) for p in pts)], fill=255)
        return np.asarray(im.resize((s.W, s.H), Image.LANCZOS)).astype(np.float32)/255

def lerp(a, b, t): return a + (b-a)*t[..., None]

def paint(m, frame_name):
    W, H, sc = m.W, m.H, m.scale
    # --- heights and shading on a coarser grid ---
    TX, TY = m.grid(m.tres)
    land_t = 1 - np.asarray(Image.fromarray((m.mask([SEA_F, LAKE_F], 1)*255).astype(np.uint8)).resize((TX.shape[1], TX.shape[0]), Image.BILINEAR)).astype(np.float32)/255
    h = terrain(TX, TY) * land_t
    z = h * 1.9
    gy, gx = np.gradient(z, 1/m.tres)
    az, alt = math.radians(315), math.radians(42)
    slope = np.arctan(np.hypot(gx, gy)); aspect = np.arctan2(-gx, gy)
    I = math.sin(alt)*np.cos(slope) + math.cos(alt)*np.sin(slope)*np.cos(az - math.pi/2 - aspect)
    shade = m.up(I/math.sin(alt)); hh = m.up(h)
    sea_d = m.up(seg_dist(TX, TY, COAST_F)); lake_d = m.up(seg_dist(TX, TY, LAKE_F + [LAKE_F[0]]))
    FX, FY = m.grid(sc)
    # --- masks at full size ---
    sea = m.mask([SEA_F]); lake = m.mask([LAKE_F]); small = m.mask(LAKES)
    water = np.clip(sea + lake + small, 0, 1); land = 1 - water
    fo, fi, heart = m.mask([FOREST_OUT_F]), m.mask([FOREST_IN_F]), m.mask([HEART_F])
    swamp = np.clip(fo - fi, 0, 1) * (1 - smooth01((FX-54)/2.5))     # the dark swamp rings it W, S and N
    cliffwood = np.clip(fo - fi, 0, 1) * smooth01((FX-54)/2.5)          # east of it the forest runs to the cliffs
    delta = m.mask([DELTA])
    # forests of Kolradia: dense north of the old road, sparse south of it (the dwarves cut them), none on the farm rings
    nf = fbm(FX, FY, 1/38, 5, 12)
    north = smooth01((-FY-2)/10)
    bb = np.exp(-(((FX+160)/115)**2 + ((FY+10)/90)**2)**2)      # the Breadbasket: mostly cleared for grain
    kfor = np.where(FX > -298, 1, 0) * (north*smooth01((nf-.5-.2*bb)/.04) + (1-north)*smooth01((fbm(FX, FY, 1/14, 4, 13)-.66)/.03))
    kfor *= smooth01((np.hypot(FX, FY)-28)/4) * (1-delta) * smooth01((np.hypot(FX-52, FY+72)-18)/4)
    kfor *= smooth01((.36-hh)/.06) * (1 - fo)
    # --- land colours ---
    t = np.clip(hh/.9, 0, 1)
    ramp_h = [0, .14, .3, .48, .7, 1.0]
    ramp_c = [np.array(hexc(c), np.float32) for c in ('#cdd3a0', '#d6d4a2', '#d9c999', '#c9b896', '#b9aa90', '#cfc4b0')]
    col = np.zeros((H, W, 3), np.float32)
    for i in range(len(ramp_h)-1):
        k = np.clip((t-ramp_h[i])/(ramp_h[i+1]-ramp_h[i]), 0, 1); sel = (t >= ramp_h[i]) & (t <= ramp_h[i+1])
        col[sel] = (ramp_c[i] + (ramp_c[i+1]-ramp_c[i])*k[sel][:, None])
    # the steppe: tawny, drier to the west; the Grasslands greener
    steppe = smooth01((-300-FX)/18) * smooth01((.3-hh)/.15)
    dry = np.clip((-FX-300)/300, 0, 1)
    sc_ = lerp(np.array(hexc('#dccf98'), np.float32)*np.ones_like(col), np.array(hexc('#e8cf96'), np.float32)*np.ones_like(col), dry)
    grass = np.exp(-(((FX+520)/70)**2 + ((FY-40)/45)**2))
    sc_ = lerp(sc_, np.array(hexc('#cfd39a'), np.float32)*np.ones_like(col), grass*.8)
    sv = fbm(FX, FY, 1/9, 4, 31)
    sc_ = sc_ * (.94 + .12*sv)[..., None]
    sc_ = lerp(sc_, np.array(hexc('#c5c58e'), np.float32)*np.ones_like(col), smooth01((sv-.62)/.08)*.6)
    col = lerp(col, sc_, steppe)
    # farmland patchwork: the Breadbasket, the farm rings, Kolradia's clearings
    farm = (FX > -296) * smooth01((.3-hh)/.12) * (1-kfor) * smooth01((FY+2-0)/1e9 + 1)
    ang = .35*np.sin(FX/60) + .2*np.cos(FY/45)
    u = FX*np.cos(ang) - FY*np.sin(ang); v = FX*np.sin(ang) + FY*np.cos(ang)
    cw = 1.3 if sc > 5 else 2.6
    cid = hashn(np.floor(u/cw + .4*vnoise(FX, FY, .5, 3)), np.floor(v/(cw*.62)), 7)
    tints = np.array([hexc(c) for c in ('#e4d8a2', '#d3d39a', '#e9ddb0', '#cfcb92', '#dccb8f', '#c9cf98')], np.float32)
    pc = tints[np.minimum((cid*6).astype(int), 5)]
    edge = (np.abs((u/cw + .4*vnoise(FX, FY, .5, 3)) % 1 - .5) > .47) | (np.abs((v/(cw*.62)) % 1 - .5) > .45)
    pc = np.where(edge[..., None], pc*.9, pc)
    farmw = farm * np.clip(.55 + .45*fbm(FX, FY, 1/25, 3, 44), 0, 1)
    if sc > 5:   # near the town the rings are all farmland
        farmw = np.maximum(farmw, smooth01((27-np.hypot(FX, FY))/3) * (FX < 4))
    col = lerp(col, pc, farmw*.85)
    # fens of the delta: long strips behind dikes
    du = (FX*.8 - FY*.6); strip = hashn(np.floor(du/(.9 if sc > 5 else 1.6)), np.floor((FX*.6+FY*.8)/6), 5)
    fen = np.array(hexc('#c9d4a8'), np.float32) + (strip[..., None]-.5)*np.array([18, 14, 10], np.float32)
    col = lerp(col, fen, delta*.95)
    # forest floor, the swamp, the sunny heart
    col = lerp(col, np.array(hexc('#a8b07e'), np.float32)*np.ones_like(col), np.clip(kfor, 0, 1)*.9)
    col = lerp(col, np.array(hexc('#9aa775'), np.float32)*np.ones_like(col), np.clip(fi + cliffwood, 0, 1)*.9)
    sw_c = np.array(hexc('#6f7552'), np.float32) + (fbm(FX, FY, 1.2, 3, 66)[..., None]-.5)*40
    col = lerp(col, sw_c, swamp)
    pools = swamp * smooth01((fbm(FX, FY, .45, 3, 88)-.6)/.03)            # black pools in the swamp
    col = lerp(col, np.array(hexc('#4c5a50'), np.float32)*np.ones_like(col), pools*.9)
    col = lerp(col, np.array(hexc('#e9e79a'), np.float32)*np.ones_like(col), heart*.95)
    # relief: light from the north-west
    k = np.where(hh > .3, 1.0, .75)
    f = 1 + k*(shade-1)*1.05
    col = col * np.clip(f, .45, 1.35)[..., None]
    # --- water ---
    seac = lerp(np.array(hexc('#c5dad2'), np.float32)*np.ones_like(col), np.array(hexc('#8fb1b4'), np.float32)*np.ones_like(col), np.clip(sea_d/35, 0, 1)**.7)
    deep = np.exp(-(((FX-42)/12)**2 + ((FY-6)/9)**2))       # "bottomless": the deep water
    lakec = lerp(np.array(hexc('#c0d8d0'), np.float32)*np.ones_like(col), np.array(hexc('#86a9ae'), np.float32)*np.ones_like(col), np.clip(lake_d/6, 0, 1)*.6 + deep*.4)
    smallc = np.array(hexc('#b4cfcb'), np.float32)
    col = col*land[..., None] + seac*sea[..., None] + lakec*lake[..., None] + smallc*np.clip(small-lake, 0, 1)[..., None]
    # ripple lines off the coasts, fading out
    def ripples(dist, wmask, spacing_px, n, dark):
        out = np.zeros((H, W), np.float32); dpx = dist*sc
        for i in range(n):
            r_ = spacing_px*(i+1)**1.25; a = (1 - i/n)**1.4
            out = np.maximum(out, a*np.clip(1 - np.abs(dpx-r_)/0.9, 0, 1))
        return out*wmask*dark
    rp = ripples(sea_d, sea, 5 if sc < 5 else 6, 6, .5) + ripples(lake_d, lake, 4.5, 4, .45)
    col = col*(1 - rp[..., None]) + np.array(hexc('#4d7178'), np.float32)*rp[..., None]
    # ink shores
    for msk, wcol in ((land, INK),):
        er = np.asarray(Image.fromarray((msk*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))).astype(np.float32)/255
        e2 = np.asarray(Image.fromarray((msk*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32)/255
        edge = np.clip(er - e2, 0, 1) * .85
        col = col*(1-edge[..., None]) + np.array(wcol, np.float32)*edge[..., None]
    base = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
    return base, dict(cliffwood=cliffwood, hh=hh, land=land, sea=sea, lake=lake, water=water, kfor=kfor, fi=fi, fo=fo, swamp=swamp, heart=heart, delta=delta, FX=FX, FY=FY, sea_d=sea_d)

# ---------------- glyphs, painted at twice the size ----------------
def shade_of(c, f): return tuple(int(max(0, min(255, v*f))) for v in c)

def glyphs(m, base, L, rivers, keepout):
    S = 2; W, H, sc = m.W, m.H, m.scale
    lay = Image.new('RGBA', (W*S, H*S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hh, land, FX, FY = L['hh'], L['land'], L['FX'], L['FY']
    rr = random.Random(5)
    big = sc > 5
    items = []   # (y, kind, x, size, extra)
    def at(a, X, Y):
        xi, yi = int(min(W-1, max(0, X))), int(min(H-1, max(0, Y))); return a[yi, xi]
    # mountains and hills
    sp = 24 if big else 13
    for gy_ in range(0, H, sp):
        for gx_ in range(0, W, sp):
            X, Y = gx_ + rr.uniform(0, sp), gy_ + rr.uniform(0, sp)
            if at(land, X, Y) < .9 or at(keepout, X, Y) > 0: continue
            hv = at(hh, X, Y); x_km, y_km = X/sc + m.x0, Y/sc + m.y0
            crushed = -14 < y_km < 34 and 53.5 < x_km < 58.5
            if crushed:
                if rr.random() < .8: items.append((Y, 'broken', X, (26 if big else 10)*rr.uniform(.8, 1.2), 0))
                continue
            if hv > .5:
                if rr.random() < .8*smooth01((hv-.5)/.12):
                    s_ = (46 if big else 24) * (.6 + 1.0*min(1, (hv-.5)/.55)) * rr.uniform(.85, 1.2)
                    items.append((Y, 'mtn', X, s_, hv))
            elif hv > .2:
                if rr.random() < .6*smooth01((hv-.2)/.08):
                    items.append((Y, 'hill', X, (24 if big else 14)*rr.uniform(.8, 1.25)*(.8+hv), hv))
    # Eisernberg itself
    X, Y = m.P(FERRSTAD[0], FERRSTAD[1]+1.5)
    if 0 < X < W and 0 < Y < H: items.append((Y+1, 'mtn', X, 96 if big else 40, 1.4))
    # trees
    def forest(msk, spacing, radius, cols, dens=1.0, outline=(52, 66, 34), jitter=.6, key='tree'):
        for gy_ in range(0, H, spacing):
            for gx_ in range(0, W, spacing):
                X, Y = gx_ + rr.uniform(-jitter, jitter)*spacing, gy_ + rr.uniform(-jitter, jitter)*spacing
                v = at(msk, X, Y)
                if v < .35 or rr.random() > v*dens or at(keepout, X, Y) > 0 or at(land, X, Y) < .95: continue
                items.append((Y, key, X, radius*rr.uniform(.8, 1.25), (rr.choice(cols), outline)))
    tr = 4.2 if big else 2.7
    forest(L['kfor'], int(tr*1.7), tr, [(118, 138, 78), (104, 126, 68), (131, 148, 84), (95, 118, 66)])
    forest(np.clip(L['fi'] + L['cliffwood'], 0, 1)*(1-L['heart']), int(tr*1.6), tr*1.05, [(92, 118, 62), (80, 106, 56), (104, 128, 66)])
    forest(L['heart'], int(tr*4.5), tr*1.2, [(150, 176, 80), (168, 186, 88)], dens=.55, outline=(84, 104, 40))
    forest(L['swamp'], int(tr*3.4), tr*.95, [(70, 80, 54), (62, 70, 48)], dens=.6, outline=(36, 42, 28), key='dead')
    # marsh tufts in the swamp, grass tufts on the steppe
    steppe = (FX < -305) * (hh < .3)
    for msk, n, colr in ((L['swamp'], 1, (150, 150, 96)), (steppe.astype(np.float32), 1, (128, 100, 58))):
        if not n: continue
        stp = (9 if big else 6) if msk is L['swamp'] else 12
        for gy_ in range(0, H, stp):
            for gx_ in range(0, W, stp):
                X, Y = gx_ + rr.uniform(0, stp), gy_ + rr.uniform(0, stp)
                if at(msk, X, Y) < .6 or rr.random() < .2 or at(keepout, X, Y) > 0: continue
                items.append((Y, 'tuft', X, 1, colr))
    # cliffs: the forest falls to the sea from the strip's north end up past the City's gentler land
    CL = [p for p in COAST_F if -56 < p[1] < -9]
    for (ax, ay), (bx, by) in zip(CL, CL[1:]):
        for t in (0, .5):
            x_, y_ = ax + (bx-ax)*t, ay + (by-ay)*t; X, Y = m.P(x_, y_)
            items.append((Y, 'cliff', X, (7 if big else 3.5)*rr.uniform(.8, 1.2), 0))
    items.sort(key=lambda t: t[0])
    for (Y, kind, X, s_, ex) in items:
        x, y = X*S, Y*S
        if kind == 'mtn':
            w = s_*S; hgt = w*rr.uniform(.55, .78); px = x + rr.uniform(-.14, .14)*w; top = (px, y-hgt)
            def slope(p0, p1, n, sag):
                out = []
                for i in range(1, n):
                    t = i/n; bx = p0[0] + (p1[0]-p0[0])*t; by = p0[1] + (p1[1]-p0[1])*t
                    out.append((bx + rr.uniform(-.03, .03)*w, by + sag*math.sin(t*math.pi)*hgt + rr.uniform(-.05, .05)*hgt))
                return out
            Ls = slope((x-w/2, y), top, 4, rr.uniform(-.02, .12)); Rs = slope(top, (x+w/2, y), 4, rr.uniform(-.02, .12))
            if rr.random() < .5:    # a shoulder: a lesser summit on one side
                i = rr.randrange(3); side = Ls if rr.random() < .5 else Rs
                side[i] = (side[i][0], side[i][1] - hgt*.12)
            ridge = [top] + [(px + w*(.05 + .07*k) + rr.uniform(-.03, .03)*w, y - hgt*(1 - k/3)) for k in (1, 2)] + [(px + w*.16, y)]
            light, dark = (238, 229, 208), (160, 141, 113)
            if ex > 1.2: light, dark = (232, 222, 200), (138, 120, 98)
            sil = [(x-w/2, y)] + Ls + [top] + Rs + [(x+w/2, y)]
            d.polygon(sil, fill=light)
            d.polygon([top] + Rs + [(x+w/2, y)] + list(reversed(ridge[1:])), fill=dark)
            # hatching across the shadow face
            RR = [top] + Rs + [(x+w/2, y)]
            for k in range(1, 7 if w > 50 else 5):
                t = k/(7 if w > 50 else 5)
                def along(pts, t):
                    seg = t*(len(pts)-1); i = min(int(seg), len(pts)-2); f = seg-i
                    return (pts[i][0] + (pts[i+1][0]-pts[i][0])*f, pts[i][1] + (pts[i+1][1]-pts[i][1])*f)
                a_, b_ = along(ridge, t), along(RR, t)
                d.line([a_, (a_[0] + (b_[0]-a_[0])*.85, a_[1] + (b_[1]-a_[1])*.85 + hgt*.04)], fill=INK+(120,), width=max(1, int(S*.55)))
            if ex > .8:   # snow on the high peaks
                sl = (px + (Ls[-1][0]-px)*.45, y-hgt + (Ls[-1][1]-(y-hgt))*.45); sr = (px + (Rs[0][0]-px)*.4, y-hgt + (Rs[0][1]-(y-hgt))*.4)
                d.polygon([top, sl, (sl[0] + w*.06, sl[1] - hgt*.04), (px - w*.01, y - hgt*.78), (px + w*.04, sr[1] + hgt*.02), sr], fill=(252, 250, 244))
            lw = max(2, int(S*(1.6 if big else 1.1)))
            d.line([(x-w/2-w*.06, y+S)] + sil + [(x+w/2+w*.06, y+S)], fill=INK+(255,), width=lw, joint='curve')
            d.line(ridge, fill=INK+(190,), width=max(1, lw-1), joint='curve')
        elif kind == 'hill':
            w = s_*S; hgt = w*rr.uniform(.26, .38); px = x + rr.uniform(-.1, .1)*w
            top = [(x - w/2 + w*i/12, y - hgt*math.sin(math.pi*i/12)**1.4 * (1 + (.1 if i < 6 else 0)*(px > x))) for i in range(13)]
            d.polygon(top, fill=(226, 213, 176))
            d.polygon(top[6:] + [(x + w*.08, y)], fill=(184, 166, 124))
            d.line(top[1:-1], fill=INK+(225,), width=max(2, int(S*.85)), joint='curve')
            for k in (8, 10):
                a_ = top[k]; d.line([a_, (a_[0] - w*.04, a_[1] + hgt*.45)], fill=INK+(110,), width=max(1, S//2))
        elif kind == 'broken':   # the crushed mountains: toppled, split peaks and rubble
            w = s_*S; hgt = w*rr.uniform(.4, .7); tilt = rr.uniform(-.35, .35)*w
            pts = [(x-w/2, y), (x-w*.25+tilt, y-hgt*.7), (x+tilt*.6, y-hgt), (x+w*.1+tilt, y-hgt*.55), (x+w*.2, y-hgt*.62), (x+w/2, y)]
            d.polygon(pts, fill=(205, 190, 160)); d.polygon([pts[2], pts[3], pts[4], pts[5], (x+w*.05, y)], fill=(150, 132, 108))
            d.line(pts, fill=INK+(255,), width=max(2, int(S*.9)))
            d.line([(x+tilt*.3, y-hgt*.5), (x+w*.05, y-hgt*.25), (x-w*.05, y)], fill=INK+(180,), width=max(1, int(S*.6)))
            for _ in range(3):
                rx_, ry_ = x + rr.uniform(-w*.7, w*.7), y + rr.uniform(-1, 3)*S; r_ = rr.uniform(.6, 1.4)*S
                d.ellipse([rx_-r_, ry_-r_, rx_+r_, ry_+r_], fill=(120, 104, 84))
        elif kind in ('tree', 'dead'):
            r_ = s_*S; c, oc = ex
            d.ellipse([x-r_+r_*.45, y-r_+r_*.5, x+r_+r_*.45, y+r_+r_*.5], fill=(40, 50, 26, 90))
            if kind == 'dead':
                d.line([(x, y+r_*.9), (x, y-r_*.2)], fill=(46, 40, 30), width=max(1, int(S*.8)))
                d.ellipse([x-r_*.8, y-r_*1.1, x+r_*.8, y+r_*.3], fill=c, outline=oc, width=max(1, S//2))
            else:
                d.ellipse([x-r_, y-r_, x+r_, y+r_], fill=c, outline=oc, width=max(1, S//2))
                hl = tuple(min(255, int(v*1.22)) for v in c)
                d.ellipse([x-r_*.62, y-r_*.7, x+r_*.1, y-r_*.02], fill=hl)
        elif kind == 'cliff':
            w = s_*S
            d.polygon([(x - S, y - w*.5), (x + w, y - w*.35), (x + w*1.1, y + w*.5), (x - S, y + w*.6)], fill=(170, 152, 122))
            d.line([(x + w*.35, y - w*.4), (x + w*.45, y + w*.5)], fill=INK+(170,), width=max(1, S//2))
            d.line([(x + w*.75, y - w*.3), (x + w*.8, y + w*.5)], fill=INK+(170,), width=max(1, S//2))
            d.line([(x + w, y - w*.35), (x + w*1.1, y + w*.5)], fill=INK+(230,), width=max(1, int(S*.8)))
        elif kind == 'tuft':
            col_ = ex + (200,)
            for dx_, dy_ in ((-2.2, -3), (0, -4), (2.2, -3)):
                d.line([(x + dx_*.4*S, y), (x + dx_*S, y + dy_*S*(1.1 if big else .8))], fill=col_, width=max(1, int(S*.5)))
    lay = lay.resize((W, H), Image.LANCZOS)
    out = base.convert('RGBA'); out.alpha_composite(lay)
    return out

def draw_rivers(m, base):
    """Rivers into the paint, before the glyphs: dark banks, light water, widening downstream."""
    S = 2; W, H, sc = m.W, m.H, m.scale
    lay = Image.new('RGBA', (W*S, H*S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    def river(pts, w0, w1):
        P = [m.P(*p) for p in pts]; n = len(P)
        for pass_, col, extra in ((0, (60, 96, 104, 255), 1.4), (1, (150, 190, 194, 255), 0)):
            for i in range(n-1):
                w = (w0 + (w1-w0)*i/(n-1) + extra)*S
                a, b = (P[i][0]*S, P[i][1]*S), (P[i+1][0]*S, P[i+1][1]*S)
                d.line([a, b], fill=col, width=max(1, int(w)))
                r = w/2; d.ellipse([b[0]-r, b[1]-r, b[0]+r, b[1]+r], fill=col)
    k = 1.7 if sc > 5 else 1
    for t in TRIBS_P: river(t, .8*k, 1.8*k)
    river(KOLRA_P, 1.6*k, 4.2*k)
    for a in ARMS_P[:2]: river(a, 2.6*k, 2.2*k)
    river(ARMS_P[2], 3.2*k, 3*k)
    river(list(reversed(CASS_P)), 1.0*k, 3.2*k)
    lay = lay.resize((W, H), Image.LANCZOS); out = base.convert('RGBA'); out.alpha_composite(lay); return out.convert('RGB')

def paper(img, seed):
    """Parchment: grain, faint stains, browned edges."""
    W, H = img.size; a = np.asarray(img).astype(np.float32)
    rr = np.random.default_rng(seed)
    grain = rr.normal(0, 1, (H//2+1, W//2+1)).astype(np.float32)
    grain = np.asarray(Image.fromarray(grain, 'F').resize((W, H), Image.BILINEAR))[:H, :W]
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    stain = fbm(X/W*900, Y/W*900, 1/180, 4, seed)
    ex = np.minimum(np.minimum(X, W-X), np.minimum(Y, H-Y)) / (min(W, H)*.12)
    vign = .78 + .22*smooth01(ex)
    f = (1 + grain*.025) * (.93 + .1*stain) * vign
    tint = np.array([1.0, .97, .9], np.float32)
    a = a * f[..., None] * (1 - (1-vign)[..., None]*(1-tint))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

# ---------------- lettering and inked symbols (SVG, rendered by Chromium) ----------------
FONTS = {k: base64.b64encode(open(os.path.join(HERE, 'fonts', f), 'rb').read()).decode() for k, f in
         (('fell', 'IMFeENrm28P.ttf'), ('felli', 'IMFeENit28P.ttf'), ('fellsc', 'IMFeENsc28P.ttf'))}

class Ink:
    def __init__(s, m, k=1.0): s.m = m; s.b = []; s.k = k
    def add(s, x): s.b.append(x)
    def pth(s, pts, closed=False):
        P = [s.m.P(*p) for p in pts]; return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in P) + (' Z' if closed else '')
    def line(s, pts, col, w, dash=None, op=1, halo=None, smooth=True):
        P = catmull(pts, 4) if smooth and len(pts) > 2 else pts
        da = f' stroke-dasharray="{dash}"' if dash else ''
        if halo: s.add(f'<path d="{s.pth(P)}" fill="none" stroke="{halo}" stroke-width="{w+2.6}" stroke-opacity=".6" stroke-linecap="round" stroke-linejoin="round"/>')
        s.add(f'<path d="{s.pth(P)}" fill="none" stroke="{col}" stroke-width="{w}" stroke-opacity="{op}"{da} stroke-linecap="round" stroke-linejoin="round"/>')
    def text(s, x, y, t, size=14, font='fell', anchor='middle', col='#3b2a1a', spacing=0, rot=0, halo=True, weight='normal', op=1):
        size = round(size*s.k); X, Y = s.m.P(x, y); tr = f' transform="rotate({rot} {X:.0f} {Y:.0f})"' if rot else ''
        fam = {'fell': 'Fell', 'i': 'FellI', 'sc': 'FellSC'}[font]
        hl = f' paint-order="stroke" stroke="#f1e4c2" stroke-width="{max(2.5, size*.22):.1f}" stroke-opacity=".8" stroke-linejoin="round"' if halo else ''
        s.add(f'<text x="{X:.1f}" y="{Y:.1f}" font-family="{fam}" font-size="{size}" fill="{col}" fill-opacity="{op}" font-weight="{weight}" letter-spacing="{spacing}" text-anchor="{anchor}"{hl}{tr}>{t}</text>')
    def curved(s, pts, t, size, font='i', col='#3b5d66', spacing=1, idn=[0]):
        idn[0] += 1; i = f'cp{idn[0]}'
        s.add(f'<path id="{i}" d="{s.pth(catmull(pts, 6))}" fill="none"/>')
        fam = {'fell': 'Fell', 'i': 'FellI', 'sc': 'FellSC'}[font]
        s.add(f'<text font-family="{fam}" font-size="{size}" fill="{col}" letter-spacing="{spacing}" paint-order="stroke" stroke="#f1e4c2" stroke-width="3" stroke-opacity=".7"><textPath href="#{i}" startOffset="50%" text-anchor="middle">{t}</textPath></text>')
    def dot(s, x, y, r, fill='#3b2a1a'):
        X, Y = s.m.P(x, y); s.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{r}" fill="{fill}" stroke="#f1e4c2" stroke-width="1.2"/>')
    def fort(s, x, y, w=7, col='#3b2a1a'):
        X, Y = s.m.P(x, y)
        s.add(f'<g stroke="{col}" stroke-width="1.3" stroke-linejoin="round"><path d="M{X-w:.1f} {Y+w*.7:.1f} V{Y-w*.3:.1f} h{w*.4:.1f} v-{w*.3:.1f} h{w*.4:.1f} v{w*.3:.1f} h{w*.4:.1f} v-{w*.3:.1f} h{w*.4:.1f} v{w*.3:.1f} h{w*.4:.1f} v-{w*.3:.1f} h{w*.4:.1f} V{Y+w*.7:.1f} Z" fill="#eadcb8"/>'
              f'<path d="M{X-w*.35:.1f} {Y-w*.6:.1f} v-{w*.7:.1f} h{w*.7:.1f} v{w*.7:.1f}" fill="#d8c69c"/><path d="M{X-w*.2:.1f} {Y+w*.7:.1f} v-{w*.45:.1f} a{w*.2:.1f} {w*.2:.1f} 0 0 1 {w*.4:.1f} 0 v{w*.45:.1f}" fill="#3b2a1a"/></g>')
    def tower(s, x, y, h=22):
        X, Y = s.m.P(x, y)
        s.add(f'<g stroke="#3b2a1a" stroke-width="1.2"><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="7" ry="2.5" fill="#00000030" stroke="none"/>'
              f'<path d="M{X-4:.1f} {Y:.1f} L{X-3:.1f} {Y-h:.1f} L{X+3:.1f} {Y-h:.1f} L{X+4:.1f} {Y:.1f} Z" fill="#e8dcc0"/>'
              f'<path d="M{X+.5:.1f} {Y:.1f} L{X+.5:.1f} {Y-h:.1f} L{X+3:.1f} {Y-h:.1f} L{X+4:.1f} {Y:.1f} Z" fill="#b6a684" stroke="none"/>'
              f'<path d="M{X-5:.1f} {Y-h:.1f} L{X:.1f} {Y-h-9:.1f} L{X+5:.1f} {Y-h:.1f} Z" fill="#5a6f8a"/>'
              f'<circle cx="{X:.1f}" cy="{Y-h*.6:.1f}" r="1.2" fill="#f7d94a" stroke="none"/></g>')
    def town(s, x, y, k=1.0):
        X, Y = s.m.P(x, y)
        hs = [(-7, 2, 6, 5), (0, -1, 7, 7), (7, 2, 6, 5), (-3, 6, 5, 4), (4, 6, 5, 4)]
        g = ''.join(f'<path d="M{X+dx*k-w*k/2:.1f} {Y+dy*k:.1f} v-{h*k*.55:.1f} l{w*k/2:.1f} -{h*k*.45:.1f} l{w*k/2:.1f} {h*k*.45:.1f} v{h*k*.55:.1f} Z" fill="#e9d9b2"/>'
                    f'<path d="M{X+dx*k-w*k/2:.1f} {Y+dy*k-h*k*.55:.1f} l{w*k/2:.1f} -{h*k*.45:.1f} l{w*k/2:.1f} {h*k*.45:.1f}" fill="#a0452a"/>' for dx, dy, w, h in sorted(hs, key=lambda t: t[1]))
        s.add(f'<g stroke="#3b2a1a" stroke-width="1" stroke-linejoin="round">{g}</g>')
    def compass(s, X, Y, r=46):
        pts = []
        g = f'<g stroke="#3b2a1a" stroke-width="1"><circle cx="{X}" cy="{Y}" r="{r*.62:.1f}" fill="none" stroke-width="1.2"/><circle cx="{X}" cy="{Y}" r="{r*.56:.1f}" fill="none" stroke-width=".6"/>'
        for i in range(8):
            a = math.radians(i*45); L = r if i % 2 == 0 else r*.6; w = r*.13
            tip = (X + L*math.sin(a), Y - L*math.cos(a)); l_ = (X + w*math.sin(a-1.5708), Y - w*math.cos(a-1.5708)); r_ = (X + w*math.sin(a+1.5708), Y - w*math.cos(a+1.5708))
            g += f'<path d="M{X} {Y} L{l_[0]:.1f} {l_[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f} Z" fill="#f1e4c2"/><path d="M{X} {Y} L{r_[0]:.1f} {r_[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f} Z" fill="{"#a0452a" if i == 0 else "#3b2a1a"}"/>'
        g += f'<circle cx="{X}" cy="{Y}" r="3" fill="#3b2a1a"/></g>'
        s.add(g); s.add(f'<text x="{X}" y="{Y-r-6}" font-family="FellSC" font-size="22" text-anchor="middle" fill="#3b2a1a">N</text>')
    def scalebar(s, X, Y, days, km=25):
        L = days*km*s.m.scale; g = f'<rect x="{X-22}" y="{Y-34}" width="{L+44:.0f}" height="66" fill="#efe2c0" fill-opacity=".93" stroke="#3b2a1a" stroke-width="1.2"/><g stroke="#3b2a1a">'
        for i in range(days):
            g += f'<rect x="{X+L*i/days:.1f}" y="{Y-3}" width="{L/days:.1f}" height="6" fill="{"#3b2a1a" if i % 2 == 0 else "#f1e4c2"}" stroke-width="1"/>'
        g += '</g>' + ''.join(f'<text x="{X+L*i/days:.1f}" y="{Y-8}" font-family="Fell" font-size="13" text-anchor="middle" fill="#3b2a1a">{i}</text>' for i in range(days+1))
        s.add(g); s.add(f'<text x="{X+L/2:.1f}" y="{Y+22}" font-family="FellI" font-size="18" text-anchor="middle" fill="#3b2a1a">days on foot or by cart (a day ≈ {km} km)</text>')
    def svg(s, W, H, base_png):
        img = base64.b64encode(open(base_png, 'rb').read()).decode()
        ff = ''.join(f'@font-face{{font-family:{n};src:url(data:font/ttf;base64,{FONTS[k]})}}' for n, k in (('Fell', 'fell'), ('FellI', 'felli'), ('FellSC', 'fellsc')))
        pat = ('<pattern id="rouge" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#b5452e" stroke-width="2.2" stroke-opacity=".42"/></pattern>')
        frame = (f'<rect x="8" y="8" width="{W-16}" height="{H-16}" fill="none" stroke="#3b2a1a" stroke-width="3"/>'
                 f'<rect x="15" y="15" width="{W-30}" height="{H-30}" fill="none" stroke="#3b2a1a" stroke-width="1"/>'
                 + ''.join(f'<rect x="{x-7}" y="{y-7}" width="14" height="14" fill="#e9dbb5" stroke="#3b2a1a" stroke-width="1.5" transform="rotate(45 {x} {y})"/>' for x, y in ((11.5, 11.5), (W-11.5, 11.5), (11.5, H-11.5), (W-11.5, H-11.5))))
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs><style>{ff}</style>{pat}</defs>'
                f'<image href="data:image/png;base64,{img}" width="{W}" height="{H}"/>' + ''.join(s.b) + frame + '</svg>')

def render(svg_path, png_path, W, H):
    js = f"""const {{chromium}} = require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:{W},height:{H}}}}});
await p.goto('file://{svg_path}');await p.waitForTimeout(400);await p.screenshot({{path:'{png_path}'}});await b.close();}})();"""
    subprocess.run(['node', '-e', js], check=True)

def keepout_mask(m, lines_px):
    """Where glyphs must not go: rivers and roads, with a margin in pixels."""
    im = Image.new('L', (m.W, m.H), 0); d = ImageDraw.Draw(im)
    for pts, w in lines_px:
        d.line([m.P(*p) for p in pts], fill=255, width=int(w), joint='curve')
    return np.asarray(im).astype(np.float32)/255

def legend(ink, X, Y):
    ink.add(f'<rect x="{X}" y="{Y}" width="290" height="66" fill="#efe2c0" fill-opacity=".92" stroke="#3b2a1a" stroke-width="1.2"/>'
            f'<text x="{X+14}" y="{Y+26}" font-family="Fell" font-size="16" fill="#3b2a1a">Upright black: in the docs or your words</text>'
            f'<text x="{X+14}" y="{Y+50}" font-family="FellI" font-size="16" fill="{GUESS}">Rust italic, "?": Claude\'s guess</text>')

def cartouche(ink, X, Y, title, sub, w):
    ink.add(f'<g><rect x="{X}" y="{Y}" width="{w}" height="70" fill="#efe2c0" fill-opacity=".93" stroke="#3b2a1a" stroke-width="2"/>'
            f'<rect x="{X+5}" y="{Y+5}" width="{w-10}" height="60" fill="none" stroke="#3b2a1a" stroke-width=".8"/>'
            f'<text x="{X+w/2}" y="{Y+36}" font-family="FellSC" font-size="30" text-anchor="middle" fill="#3b2a1a" letter-spacing="2">{title}</text>'
            f'<text x="{X+w/2}" y="{Y+56}" font-family="FellI" font-size="14" text-anchor="middle" fill="{GUESS}">{sub}</text></g>')

def roads_and_places_lake(m, ink):
    RD = '#6e4f2a'
    ink.line(NORTH_ROAD, RD, 2.6, '10 5', halo='#f1e4c2')
    ink.line(SOUTH_ROAD, RD, 2.6, '10 5', halo='#f1e4c2', smooth=False)
    ink.line([(0,0),(-25,1),(-55,-1),(-95,0)], RD, 3.4, '14 5', halo='#f1e4c2')
    ink.line(OLD_ROAD_LAKE, '#5f6f70', 2.2, '3 5', op=.85)
    # the zone rouge and the ruined Sea Road
    ink.add(f'<path d="{ink.pth(catmull(ROUGE, 4, True), True)}" fill="url(#rouge)" stroke="#b5452e" stroke-width="1.1" stroke-dasharray="5 3"/>')
    ink.line(SEA_ROAD, '#4a3a2a', 2.4, '2 5')
    for y in TUNNELS:   # the road goes under the rock: a portal at each end
        x = road_x(y); X0, Y0 = m.P(x, y-1.6); X1, Y1 = m.P(x, y+1.6)
        ink.add(f'<path d="M{X0:.1f} {Y0:.1f} L{X1:.1f} {Y1:.1f}" stroke="#f1e4c2" stroke-width="6" opacity=".8"/>'
                f'<path d="M{X0:.1f} {Y0:.1f} L{X1:.1f} {Y1:.1f}" stroke="#6e4f2a" stroke-width="2" stroke-dasharray="2 3" opacity=".7"/>')
        for (X, Y) in ((X0, Y0), (X1, Y1)):
            ink.add(f'<path d="M{X-8:.0f} {Y+4:.0f} Q{X:.0f} {Y-12:.0f} {X+8:.0f} {Y+4:.0f} Z" fill="#9b8a6e" stroke="#3b2a1a" stroke-width="1.3"/>'
                    f'<path d="M{X-4:.0f} {Y+4:.0f} Q{X:.0f} {Y-4:.0f} {X+4:.0f} {Y+4:.0f} Z" fill="#241a12"/>')
    for gi, group in enumerate(CAVES):   # cave mouths; each group its own system, none joined
        gx = sum(p[0] for p in group)/len(group); gy = sum(p[1] for p in group)/len(group)
        pts = [(gx + (3.6 if len(group) > 2 else 2.8)*math.cos(t)*(1 + .15*math.sin(3*t+gi)), gy + (3.2 if len(group) > 2 else 2.4)*math.sin(t)) for t in [k/16*6.283 for k in range(16)]]
        ink.add(f'<path d="{ink.pth(catmull(pts, 3, True), True)}" fill="#3b2a1a" fill-opacity=".08" stroke="#4a3a2a" stroke-width="1" stroke-dasharray="2 3"/>')
        for (x, y) in group:
            X, Y = m.P(x, y); ink.add(f'<path d="M{X-5:.0f} {Y+3:.0f} Q{X:.0f} {Y-7:.0f} {X+5:.0f} {Y+3:.0f} Z" fill="#241a12" stroke="#3b2a1a" stroke-width=".8"/>')

def lake_lands():
    m = Painter(-95, -110, 135, 150, 8, 4, 1)
    base, L = paint(m, 'lake')
    base = draw_rivers(m, base)
    ko = keepout_mask(m, [(NORTH_ROAD, 26), (SOUTH_ROAD, 24), ([(0,0),(-95,0)], 22), (CASS_P, 26), (KOLRA_P, 30), (CITY_ARM, 60), (SEA_ROAD, 4)]
                      + [(t, 18) for t in TRIBS_P] + [([(road_x(y), y-2), (road_x(y), y+2)], 40) for y in TUNNELS]
                      + [([(x-1, y), (x+1, y)], 36) for g_ in CAVES for (x, y) in g_])
    ko = np.maximum(ko, m.mask([catmull(DELTA, 3, True)])) ; ko = np.maximum(ko, (np.hypot(L['FX']-52.5, L['FY']+69.5) < 15).astype(np.float32))
    ko = np.maximum(ko, (np.hypot(L['FX'], L['FY']) < 3).astype(np.float32))
    ko = np.maximum(ko, (np.hypot(L['FX']-FERRSTAD[0], (L['FY']-FERRSTAD[1])*1.4) < 7).astype(np.float32))
    img = glyphs(m, base, L, None, ko).convert('RGB')
    img = paper(img, 3)
    bp = f'{OUT}/lake-lands-painted-base.png'; img.save(bp)
    ink = Ink(m, 1.35)
    # farm rings
    for i, rad in enumerate([6, 12, 18, 25]):
        ink.line(G['wobbly_ring'](0, 0, rad, 50, .04, 10+i, (95, 265)), '#7a5d2c', 1.2, '5 5', op=.75, smooth=False)
    for x, y, t in [(-4.5, 7.5, '1'), (-9.5, 11, '2'), (-15, 15, '3'), (-21, 18.5, '4')]: ink.text(x, y, t, 15, col='#7a5d2c')
    roads_and_places_lake(m, ink)
    # the City
    city(m, ink, 14, 10, True)
    # places
    ink.town(0, 0, 1.3)
    ink.tower(44.6, -25.5, 26)
    Xs, Ys = m.P(31, -27); ink.add(f'<g opacity=".85"><circle cx="{Xs:.0f}" cy="{Ys:.0f}" r="8" fill="#f7d94a" stroke="#b5902a"/>' + ''.join(
        f'<line x1="{Xs+11*math.cos(a):.1f}" y1="{Ys+11*math.sin(a):.1f}" x2="{Xs+16*math.cos(a):.1f}" y2="{Ys+16*math.sin(a):.1f}" stroke="#b5902a" stroke-width="1.5"/>' for a in [k*.785 for k in range(8)]) + '</g>')
    X, Y = m.P(*FERRSTAD); ink.add(f'<g stroke="#3b2a1a" stroke-width="1.4"><path d="M{X-9:.0f} {Y+6:.0f} V{Y-4:.0f} Q{X:.0f} {Y-14:.0f} {X+9:.0f} {Y-4:.0f} V{Y+6:.0f} Z" fill="#8a7458"/><path d="M{X-5:.0f} {Y+6:.0f} V{Y-2:.0f} Q{X:.0f} {Y-8:.0f} {X+5:.0f} {Y-2:.0f} V{Y+6:.0f} Z" fill="#241a12"/></g>')
    # fishing spots
    SPOTS = [(2.3,0.2,'a','reedy shore'),(9.6,5.5,'b','still water'),(12.3,-5.5,'c','swamp'),(19.5,14,'d','river mouth'),(27.5,20,'e','lower river'),(27.3,26.5,'f','upper river'),
             (31,11,'g','rocky shore'),(33,5,'h','open water'),(43.9,8.4,'i','deep water'),(45.5,-24,'j','the Mage Tower pools')]
    for (x, y, k, t) in SPOTS:
        ink.dot(x, y, 3.2, '#1f5a5a'); ink.text(x+1.4, y-.8, k, 15, anchor='start', col='#1f5a5a', font='i')
    X0, Y0 = m.P(68.5, 115.2); ink.add(f'<rect x="{X0:.0f}" y="{Y0:.0f}" width="{61.5*m.scale:.0f}" height="{17.5*m.scale:.0f}" fill="#efe2c0" fill-opacity=".93" stroke="#3b2a1a" stroke-width="1.2"/>')
    ink.text(70, 118, 'Fishing spots, as on the in-game map', 15, anchor='start', col='#1f5a5a', font='i')
    for i, (x, y, k, t) in enumerate(SPOTS):
        ink.text(70 + (i//5)*28, 121.5 + (i%5)*2.6, f'{k}  {t}', 15, anchor='start', col='#1f5a5a')
    # names
    T = ink.text
    T(100, -40, 'THE GREAT SEA', 34, 'sc', spacing=10, rot=90, col='#2f5560')
    T(-45, -92, 'KOLRADIA', 30, 'sc', spacing=8); T(-45, -87.5, 'the human kingdom (a placeholder name), to the north', 15, 'i')
    T(31, 3.6, 'THE LAKE', 32, 'sc', spacing=9, col='#2f5560')
    T(37, 12.5, 'once the elven valley; "bottomless"', 14, 'i', col='#2f5560'); T(37, 15, 'drowned elven capital here?', 14, 'i', col=GUESS)
    T(16, -1.3, 'the Old Road, on under the water', 13, 'i', col='#4a5a5a')
    T(30, -36.6, 'THE FOREST', 18, 'sc', spacing=4, col='#2f3a1f')
    T(30, -45.5, 'the dark swamp, never fully daytime', 14, 'i', col='#2a3318')
    T(8.6, -30, 'dark swamp', 13, 'i', rot=-90, col='#2a3318')
    T(31, -20.5, 'the sunny heart: lush, peaceful, every day sunny', 13, 'i', col='#4d4a12')
    T(13, -7.3, 'the Swamp', 15, 'fell', col='#2a3318')
    T(44.6, -32.5, 'a Mage Tower', 15, 'sc'); T(44.6, -30, 'one of a network, elven leftovers', 12, 'i')
    T(64.5, -36, 'the forest runs to the sea: cliff forests', 13, 'i', rot=90)
    T(66, -52, 'gentler land', 13, 'i')
    T(63, 14, 'the crushed mountains: a thin strip between lake and sea (think Hel)', 13, 'i', rot=90)
    T(-3, -8.2, 'THE OLD CROSSROADS', 19, 'sc', anchor='end', spacing=1); T(-3, -5.2, 'the inn, the linden, the well', 14, 'i', anchor='end')
    T(-62, 5.3, 'THE OLD ROAD (elven) → the Breadbasket (6 days),', 14, 'fell'); T(-62, 8.2, 'the King\'s Gate and the forts (12), the Wildlands (20)', 14, 'fell')
    T(-6.5, -32, 'road north, round the swamp', 14, 'i', rot=-90)
    T(-40, 30.5, 'the farm rings, a day\'s walk deep', 15, 'i', col='#6a4f22')
    T(-40, 33.3, '1 orchards, hens · 2 fowl, potatoes · 3 sheep, goats, horses · 4 rye, oats', 13, 'fell', col='#6a4f22')
    T(-42, -24, 'small ponds of the lake district (ducks, geese)', 13, 'i')
    T(-50, 62, 'the Territories (the kingdom\'s, in name)', 15, 'i')
    T(36.8, 84, 'the Cassalan', 16, 'i', col='#2f5560', rot=-82)
    T(10.5, 75, 'the caravans\' road to Ferrstad', 14, 'i', rot=-84, col='#5a3f1c')
    T(-11, 66, 'mountains along the Cassalan', 13, 'i', rot=-86)
    T(38, 51, 'the caves: a massive system of unconnected parts', 13, 'i', anchor='start')
    T(9, 95, 'natural tunnels (4)', 13, 'i', anchor='end')
    T(FERRSTAD[0]-5, FERRSTAD[1]-6.2, 'FERRSTAD', 20, 'sc', anchor='end', spacing=1); T(FERRSTAD[0]-5, FERRSTAD[1]-3.6, 'inside Eisernberg, 5 days', 13, 'i', anchor='end')
    T(31, 108.4, 'the Cassalan springs underground here', 13, 'i', anchor='start')
    T(-55, 126, 'THE IRON MOUNTAINS', 22, 'sc', spacing=6)
    T(80, 74, 'the dwarves\' Sea Road', 16, 'fell', rot=-70)
    T(85, 72, 'tunnels through the strip, now unusable; a magical zone rouge ("war is Hel")', 13, 'i', rot=-70, col='#8f3a22')
    T(82, 99, 'where the war with Ferrstad was fought', 13, 'i', col='#8f3a22')
    T(36, -66.5, 'THE CITY', 22, 'sc', anchor='end', spacing=2); T(36, -63.5, 'port, castle on a hill, four bridges, 4 days', 13, 'i', anchor='end')
    ink.curved([(-62,-232),(-46,-196),(-30,-160),(-10,-132),(6,-118)][2:], 'the Kolra', 16)
    T(60, -101.5, 'the Kolra delta: fen fields behind dikes', 13, 'i', col='#4a5a3a')
    ink.compass(m.W-110, 300); ink.scalebar(60, m.H-70, 2); legend(ink, m.W-420, m.H-110)
    cartouche(ink, 40, 34, 'The Lands round the Lake', 'painted after Claude\'s sketch v4 with rk\'s corrections, 2026-12-21', 520)
    sv = f'{OUT}/lake-lands-painted.svg'; open(sv, 'w').write(ink.svg(m.W, m.H, bp))
    render(sv, f'{OUT}/lake-lands-painted.png', m.W, m.H); os.remove(bp); os.remove(sv)

def city(m, ink, rx, ry, big):
    """The City, drawn bigger than scale (rk: rule of cool): walls and towers, the river's southern arm through it,
    four bridges, the harbour, the castle on its hill."""
    cx, cy = 52.5, -69.5; rr = random.Random(9)
    ring = [(cx + rx*(1+rr.uniform(-.05, .05))*math.cos(t), cy + ry*(1+rr.uniform(-.05, .05))*math.sin(t)) for t in [k/18*6.283 for k in range(18)]]
    sw = 3 if big else 1.6
    ink.add(f'<path d="{ink.pth(catmull(ring, 3, True), True)}" fill="#e6d4ae" stroke="#3b2a1a" stroke-width="{sw}"/>')
    # houses in blocks, clear of the river
    a0, a1 = (42, -80), (63, -63.8)
    def off_river(x, y, pad):
        ux, uy = a1[0]-a0[0], a1[1]-a0[1]; tt = max(0, min(1, ((x-a0[0])*ux + (y-a0[1])*uy)/(ux*ux+uy*uy)))
        return math.hypot(x-a0[0]-ux*tt, y-a0[1]-uy*tt) > pad
    n = int(rx*ry*m.scale*m.scale/(30 if big else 18))
    for _ in range(n):
        a = rr.uniform(0, 6.283); dd = math.sqrt(rr.random())*.86
        x, y = cx + rx*dd*math.cos(a), cy + ry*dd*math.sin(a)
        if not off_river(x, y, 1.8 if big else 2.6): continue
        if big and math.hypot(x-(cx-4), y-(cy+ry*.4)) < 3.2: continue
        X, Y = m.P(x, y); w_ = rr.uniform(4, 8) if big else rr.uniform(2.5, 4); h_ = w_*rr.uniform(.6, 1)
        ink.add(f'<rect x="{X-w_/2:.1f}" y="{Y-h_/2:.1f}" width="{w_:.1f}" height="{h_:.1f}" fill="{rr.choice(["#b0503a", "#a0452a", "#c06a48", "#8f4a34"])}" stroke="#3b2a1a" stroke-width=".6"/>')
    # the river arm through the City
    P = [m.P(*p) for p in catmull(CITY_ARM, 4)]
    d_ = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in P)
    ink.add(f'<path d="{d_}" fill="none" stroke="#3c6068" stroke-width="{13 if big else 5}" stroke-linecap="round"/><path d="{d_}" fill="none" stroke="#9cc0c2" stroke-width="{10 if big else 3.4}" stroke-linecap="round"/>')
    if big:
        for t in (.22, .4, .58, .76):
            x, y = a0[0] + (a1[0]-a0[0])*t, a0[1] + (a1[1]-a0[1])*t; dx, dy = a1[0]-a0[0], a1[1]-a0[1]; L = math.hypot(dx, dy); nx, ny = -dy/L, dx/L
            X0, Y0 = m.P(x-nx*1.4, y-ny*1.4); X1, Y1 = m.P(x+nx*1.4, y+ny*1.4)
            ink.add(f'<line x1="{X0:.1f}" y1="{Y0:.1f}" x2="{X1:.1f}" y2="{Y1:.1f}" stroke="#3b2a1a" stroke-width="7"/><line x1="{X0:.1f}" y1="{Y0:.1f}" x2="{X1:.1f}" y2="{Y1:.1f}" stroke="#e9dcc0" stroke-width="4"/>')
        # wall towers
        for (x, y) in ring[::2]:
            X, Y = m.P(x, y); ink.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="4.5" fill="#d9c69c" stroke="#3b2a1a" stroke-width="1.4"/>')
        # the castle on its hill
        X, Y = m.P(cx-4, cy+ry*.4)
        ink.add(f'<ellipse cx="{X:.0f}" cy="{Y+8:.0f}" rx="24" ry="11" fill="#cdb98c" stroke="#6e5a3c" stroke-width="1"/>')
        ink.fort(cx-4, cy+ry*.33, 11)
        # piers in the harbour
        for k in range(4):
            X, Y = m.P(61.6, cy - 1 + k*1.7); ink.add(f'<line x1="{X:.0f}" y1="{Y:.0f}" x2="{X+16:.0f}" y2="{Y:.0f}" stroke="#3b2a1a" stroke-width="2.4"/>')
        for k in range(3):   # ships
            X, Y = m.P(66 + k*2.2, cy - 2 + k*2.6)
            ink.add(f'<g stroke="#3b2a1a" stroke-width="1"><path d="M{X-7:.0f} {Y:.0f} Q{X:.0f} {Y+5:.0f} {X+7:.0f} {Y:.0f} Z" fill="#7a5d3c"/><path d="M{X:.0f} {Y:.0f} V{Y-12:.0f} L{X+6:.0f} {Y-3:.0f} Z" fill="#efe6d0"/></g>')

def world():
    m = Painter(-640, -200, 170, 230, 3.2, 2, 1)
    base, L = paint(m, 'world')
    base = draw_rivers(m, base)
    ko = keepout_mask(m, [(NORTH_ROAD, 10), (SOUTH_ROAD, 8), (OLD_ROAD_W, 12), (CASS_P, 10), (KOLRA_P, 12), (SEA_ROAD, 6)] + [(t, 8) for t in TRIBS_P])
    ko = np.maximum(ko, m.mask([catmull(DELTA, 3, True)])); ko = np.maximum(ko, (np.hypot(L['FX']-52.5, L['FY']+69.5) < 11).astype(np.float32))
    for f in FORTS + [(-303, -158), (-297, -154)]: ko = np.maximum(ko, (np.hypot(L['FX']-f[0], L['FY']-f[1]) < 6).astype(np.float32))
    ko = np.maximum(ko, (np.hypot(L['FX']-FERRSTAD[0], L['FY']-FERRSTAD[1]) < 5).astype(np.float32))
    img = glyphs(m, base, L, None, ko).convert('RGB')
    img = paper(img, 5)
    bp = f'{OUT}/world-painted-base.png'; img.save(bp)
    ink = Ink(m, 1.1); T = ink.text; RD = '#6e4f2a'
    ink.line(OLD_ROAD_W, RD, 3, '13 5', halo='#f1e4c2')
    ink.line(PILGRIMS, '#b03a2e', 2, '1 6', op=.9)
    ink.line(NORTH_ROAD, RD, 2, '8 4', halo='#f1e4c2'); ink.line(SOUTH_ROAD, RD, 2, '8 4', halo='#f1e4c2', smooth=False)
    ink.add(f'<path d="{ink.pth(catmull(ROUGE, 4, True), True)}" fill="url(#rouge)" stroke="#b5452e" stroke-width="1" stroke-dasharray="4 3"/>')
    ink.line(SEA_ROAD, '#4a3a2a', 2, '2 4')
    ink.line(FORTS, '#3b2a1a', 1.2, '2 6', op=.6, smooth=False)
    for f in FORTS: ink.fort(*f, w=(11 if f == (-300, 0) else 7))
    ink.fort(-303, -158, 11); ink.fort(-296, -153, 7)
    for (x, y) in [(-470,20),(-455,28),(-480,32),(-540,-70),(-528,-64),(-420,110),(-408,104)]:
        X, Y = m.P(x, y); ink.add(f'<path d="M{X-7:.1f} {Y+4:.1f} Q{X:.1f} {Y-11:.1f} {X+7:.1f} {Y+4:.1f} Z" fill="#f0e2bf" stroke="#3b2a1a" stroke-width="1.1"/><line x1="{X:.1f}" y1="{Y-6:.1f}" x2="{X:.1f}" y2="{Y-10:.1f}" stroke="#3b2a1a"/>')
    city(m, ink, 8, 6, False)
    ink.town(0, 0, .9)
    X, Y = m.P(*FERRSTAD); ink.add(f'<g stroke="#3b2a1a" stroke-width="1.2"><path d="M{X-6:.0f} {Y+4:.0f} V{Y-3:.0f} Q{X:.0f} {Y-10:.0f} {X+6:.0f} {Y-3:.0f} V{Y+4:.0f} Z" fill="#8a7458"/><path d="M{X-3:.0f} {Y+4:.0f} V{Y-1:.0f} Q{X:.0f} {Y-5:.0f} {X+3:.0f} {Y-1:.0f} V{Y+4:.0f} Z" fill="#241a12"/></g>')
    T(128, -120, 'THE GREAT SEA', 30, 'sc', spacing=10, rot=90, col='#2f5560')
    T(-500, -40, 'THE WILDLANDS', 40, 'sc', spacing=12)
    T(-500, -30, 'steppe of the orc nomads and the Wild Folk; ~20 days', 17, 'i')
    T(-500, -23, 'drier the further west; wheat and rice from here', 16, 'i')
    T(-540, 50, 'the Grasslands, the steppe\'s grassy heart', 17, 'i')
    T(-470, 44, 'yurts', 14, 'i')
    T(-292, -80, 'THE LINE OF FORTS AND OUTPOSTS', 16, 'sc', anchor='start', spacing=2)
    T(-288, -13, 'THE KING\'S GATE, the keep, ~12 days', 16, 'sc', anchor='start'); T(-288, -8, 'the list comes from here', 14, 'i', anchor='start')
    T(-316, -150, 'the forgotten penal fort, on the Wild Folk\'s side;', 14, 'fell', anchor='end'); T(-316, -144.5, 'rumour: grown into a whole city', 14, 'i', anchor='end')
    T(-160, -42, 'THE BREADBASKET', 30, 'sc', spacing=8)
    T(-160, -34, 'the kingdom\'s grain and livestock; ~6 days', 16, 'i'); T(-160, -28, 'settlers, the horse rancher\'s dealings', 16, 'i', col=GUESS)
    T(-100, -150, 'KOLRADIA', 34, 'sc', spacing=14); T(-100, -142, 'the human kingdom, north; its Territories reach the lake', 16, 'i')
    T(-80, -187, 'lakes aplenty, none over a fifth of Our Lake; dense forest where not cleared', 15, 'i')
    T(-130, 62, 'south of the old road the dwarves cut the forests: sparse', 15, 'i')
    T(-180, 9, 'the Old Road: the ancient elven west road, practically indestructible', 16, 'fell')
    T(-240, 31, 'the blood-moon pilgrimage east, to bathe in the lake', 16, 'i', col='#b03a2e')
    T(-520, -110, 'the Mainland: this whole continent', 16, 'i')
    T(-322, 85, 'the Iron Mountains turn north: valleys and long flats', 15, 'i', rot=-90)
    T(-150, 186, 'THE IRON MOUNTAINS', 26, 'sc', spacing=8)
    T(FERRSTAD[0]+6, FERRSTAD[1]+12, 'FERRSTAD', 18, 'sc', anchor='start', spacing=1)
    T(CITY[0]-14, CITY[1]-4, 'THE CITY', 18, 'sc', anchor='end', spacing=1)
    T(-8, -9, 'the Old Crossroads', 16, 'sc', anchor='end')
    T(30, 21, 'the lake', 15, 'i', col='#2f5560')
    T(131, 40, 'the ruined Sea Road', 15, 'i', rot=72, col='#8f3a22')
    ink.curved([(-60,-215),(-40,-180),(-20,-152)], 'the Kolra', 15)
    ink.compass(m.W-95, m.H-110); ink.scalebar(60, m.H-50, 10); legend(ink, 50, m.H-170)
    cartouche(ink, 40, 34, 'The Wider World', 'painted after Claude\'s sketch v4 with rk\'s corrections, 2026-12-21', 520)
    sv = f'{OUT}/world-painted.svg'; open(sv, 'w').write(ink.svg(m.W, m.H, bp))
    render(sv, f'{OUT}/world-painted.png', m.W, m.H); os.remove(bp); os.remove(sv)

if ONLY in (None, 'lake'): lake_lands()
if ONLY in (None, 'world'): world()
