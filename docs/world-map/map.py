# Draws the wider world map of Roll for Fishing as two SVGs (the wide world, the lands round the lake).
# Coordinates in km: x east, y south, the inn at (0, 0). Black ink = from the docs/owner; rust italic = Claude's guess.
import math, random, sys
OUT = sys.argv[1]
INK, GUESS, PAPER, WATER, WLINE = '#3b2a1a', '#a0452a', '#f3e7c9', '#cddfe0', '#9fbcc2'

def owner(pts):  # owner's in-game map (960-scale pixels) -> km
    return [((X/3-19)*0.155, (Y/3-120)*0.155) for X, Y in pts]

LAKE = owner([(92,340),(150,318),(222,322),(248,300),(300,282),(340,278),(390,290),(450,345),(500,385),(550,405),
    (580,370),(610,330),(660,320),(740,358),(770,340),(830,310),(900,296),(960,298),(1010,310),(1050,380),(1065,500),
    (1050,640),(1010,760),(960,800),(905,770),(850,720),(805,680),(760,610),(660,585),(595,600),(570,690),(600,720),
    (622,800),(615,860),(560,860),(575,790),(545,730),(470,660),(450,600),(440,530),(415,490),(360,455),(345,425),
    (320,414),(232,421),(300,432),(310,460),(290,490),(245,490),(215,455),(185,410),(95,380)])
RIVER_MOUTH_S = (( 615/3-19)*.155+((560/3-19)*.155-(615/3-19)*.155)/2, (860/3-120)*.155)

class Map:
    def __init__(s, x0, y0, x1, y1, scale, title, seed):
        s.x0, s.y0, s.scale = x0, y0, scale
        s.W, s.H = int((x1-x0)*scale), int((y1-y0)*scale)
        s.rnd = random.Random(seed); s.body = []; s.title = title
    def P(s, x, y): return ((x-s.x0)*s.scale, (y-s.y0)*s.scale)
    def wob(s, pts, amp, step, closed=False):
        pts = [s.P(*p) for p in pts]; out = []
        n = len(pts) if closed else len(pts)-1
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[(i+1) % len(pts)]
            d = math.hypot(bx-ax, by-ay); k = max(1, int(d/step))
            for j in range(k):
                t = j/k; out.append((ax+(bx-ax)*t + s.rnd.uniform(-amp, amp), ay+(by-ay)*t + s.rnd.uniform(-amp, amp)))
        if not closed: out.append(pts[-1])
        return out
    def path(s, pts, closed=False):
        # Catmull-Rom through the points
        if len(pts) < 3: return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
        p = pts + pts[:2] if closed else [pts[0]] + pts + [pts[-1]]
        d = f'M{p[1][0]:.1f} {p[1][1]:.1f}' if not closed else f'M{p[0][0]:.1f} {p[0][1]:.1f}'
        rng = range(0, len(pts)) if closed else range(0, len(pts)-1)
        for i in rng:
            a, b, c, e = (p[i-1] if closed and i == 0 else p[i-1 if closed else i]), p[i], p[i+1], p[i+2] if i+2 < len(p) else p[-1]
            if closed: a, b, c, e = p[i-1] if i else pts[-1], p[i], p[i+1], p[i+2]
            else: a, b, c, e = p[i], p[i+1], p[i+2], p[min(i+3, len(p)-1)]
            c1 = (b[0]+(c[0]-a[0])/6, b[1]+(c[1]-a[1])/6); c2 = (c[0]-(e[0]-b[0])/6, c[1]-(e[1]-b[1])/6)
            d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {c[0]:.1f} {c[1]:.1f}'
        return d + (' Z' if closed else '')
    def add(s, x): s.body.append(x)
    def area(s, pts, fill, stroke=INK, sw=1.6, amp=1.5, step=10, dash=None, op=1):
        da = f' stroke-dasharray="{dash}"' if dash else ''
        s.add(f'<path d="{s.path(s.wob(pts, amp, step, True), True)}" fill="{fill}" fill-opacity="{op}" stroke="{stroke}" stroke-width="{sw}"{da} stroke-linejoin="round"/>')
    def line(s, pts, stroke=INK, sw=1.6, amp=1, step=12, dash=None, op=1):
        da = f' stroke-dasharray="{dash}"' if dash else ''
        s.add(f'<path d="{s.path(s.wob(pts, amp, step))}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-opacity="{op}"{da} stroke-linecap="round" stroke-linejoin="round"/>')
    def text(s, x, y, t, size=14, guess=False, anchor='middle', italic=False, weight='normal', spacing=0, rot=0, col=None):
        X, Y = s.P(x, y); c = col or (GUESS if guess else INK); st = 'italic' if (guess or italic) else 'normal'
        tr = f' transform="rotate({rot} {X:.0f} {Y:.0f})"' if rot else ''
        s.add(f'<text x="{X:.1f}" y="{Y:.1f}" font-size="{size}" fill="{c}" font-style="{st}" font-weight="{weight}" '
              f'letter-spacing="{spacing}" text-anchor="{anchor}" paint-order="stroke" stroke="{PAPER}" stroke-width="3" stroke-opacity=".85"{tr}>{t}</text>')
    def dot(s, x, y, r=4, fill=INK, guess=False):
        X, Y = s.P(x, y); s.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{r}" fill="{GUESS if guess else fill}" stroke="{PAPER}" stroke-width="1"/>')
    def mountains(s, pts, size=11, every=14, col=INK, op=1):
        for (x, y) in s.wob(pts, 0, every):
            x += s.rnd.uniform(-every*.3, every*.3); y += s.rnd.uniform(-every*.3, every*.3); h = size*s.rnd.uniform(.8, 1.25)
            s.add(f'<path d="M{x-h*.8:.1f} {y+h*.5:.1f} L{x:.1f} {y-h*.7:.1f} L{x+h*.8:.1f} {y+h*.5:.1f}" fill="{PAPER}" stroke="{col}" stroke-opacity="{op}" stroke-width="1.3"/>'
                  f'<path d="M{x:.1f} {y-h*.7:.1f} L{x+h*.25:.1f} {y+h*.5:.1f}" stroke="{col}" stroke-opacity="{op*.5}" stroke-width="1"/>')
    def broken(s, pts, size=10, every=13):  # crushed mountains: toppled, broken peaks
        for (x, y) in s.wob(pts, 0, every):
            x += s.rnd.uniform(-4, 4); y += s.rnd.uniform(-4, 4); h = size*s.rnd.uniform(.7, 1.1); tilt = s.rnd.uniform(-.6, .6)*h
            s.add(f'<path d="M{x-h*.8:.1f} {y+h*.5:.1f} L{x+tilt-h*.2:.1f} {y-h*.3:.1f} L{x+tilt+h*.15:.1f} {y-h*.05:.1f} L{x+h*.8:.1f} {y+h*.5:.1f}" fill="#e6d6b2" stroke="{INK}" stroke-width="1.2"/>')
    def trees(s, cx, cy, rx, ry, n, r=4, col='#5d6b3a'):
        for _ in range(n):
            a = s.rnd.uniform(0, 6.283); d = math.sqrt(s.rnd.random())
            x, y = s.P(cx + rx*d*math.cos(a), cy + ry*d*math.sin(a)); rr = r*s.rnd.uniform(.8, 1.3)
            s.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rr:.1f}" fill="#b9c08e" stroke="{col}" stroke-width="1"/>')
    def tufts(s, x0, y0, x1, y1, n, col='#a98d4f'):
        for _ in range(n):
            x, y = s.P(s.rnd.uniform(x0, x1), s.rnd.uniform(y0, y1))
            s.add(f'<path d="M{x-3:.1f} {y:.1f} l1.5 -4 M{x:.1f} {y:.1f} l0 -5 M{x+3:.1f} {y:.1f} l-1.5 -4" stroke="{col}" stroke-width="1"/>')
    def fields(s, x0, y0, x1, y1, n, w=14):
        for _ in range(n):
            x, y = s.P(s.rnd.uniform(x0, x1), s.rnd.uniform(y0, y1)); a = s.rnd.uniform(-30, 30); ww = w*s.rnd.uniform(.7, 1.3)
            s.add(f'<g transform="rotate({a:.0f} {x:.1f} {y:.1f})"><rect x="{x-ww/2:.1f}" y="{y-ww/3:.1f}" width="{ww:.1f}" height="{ww*.66:.1f}" fill="#eadcaa" stroke="#b49a5a" stroke-width=".8"/>'
                  + ''.join(f'<line x1="{x-ww/2:.1f}" y1="{y-ww/3+k*ww*.66/4:.1f}" x2="{x+ww/2:.1f}" y2="{y-ww/3+k*ww*.66/4:.1f}" stroke="#c6ad6a" stroke-width=".6"/>' for k in (1, 2, 3)) + '</g>')
    def fort(s, x, y, guess=False, big=False):
        X, Y = s.P(x, y); c = GUESS if guess else INK; w = 9 if big else 6
        s.add(f'<path d="M{X-w:.1f} {Y+w:.1f} V{Y-w*.4:.1f} h{w*.5:.1f} v-{w*.4:.1f} h{w*.5:.1f} v{w*.4:.1f} h{w*.5:.1f} v-{w*.4:.1f} h{w*.5:.1f} v{w*.4:.1f} h{w*.5:.1f} v-{w*.4:.1f} h{w*.5:.1f} V{Y+w:.1f} Z" fill="{PAPER}" stroke="{c}" stroke-width="1.4"/>')
    def svg(s, legend=True):
        defs = (f'<defs><pattern id="wv" width="26" height="14" patternUnits="userSpaceOnUse"><rect width="26" height="14" fill="{WATER}"/>'
                f'<path d="M2 8 q4 -4 8 0 t8 0" stroke="{WLINE}" fill="none" stroke-width="1"/></pattern>'
                f'<pattern id="rouge" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#b5452e" stroke-width="2.5" stroke-opacity=".45"/></pattern>'
                f'<filter id="grain"><feTurbulence baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .35 0 0 0 0 .2 0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>')
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.W}" height="{s.H}" viewBox="0 0 {s.W} {s.H}" font-family="Georgia, \'Times New Roman\', serif">'
                f'{defs}<rect width="{s.W}" height="{s.H}" fill="{PAPER}"/><rect width="{s.W}" height="{s.H}" fill="#fff" filter="url(#grain)"/>')
        frame = f'<rect x="6" y="6" width="{s.W-12}" height="{s.H-12}" fill="none" stroke="{INK}" stroke-width="2"/><rect x="11" y="11" width="{s.W-22}" height="{s.H-22}" fill="none" stroke="{INK}" stroke-width=".8"/>'
        return head + ''.join(s.body) + frame + '</svg>'
    def compass(s, X, Y, r=26):
        s.add(f'<g stroke="{INK}" fill="{INK}"><path d="M{X} {Y-r} L{X+6} {Y} L{X} {Y+r} L{X-6} {Y} Z" fill="{PAPER}"/><path d="M{X} {Y-r} L{X+6} {Y} L{X-6} {Y} Z"/>'
              f'<path d="M{X-r} {Y} L{X} {Y-5} L{X+r} {Y} L{X} {Y+5} Z" fill="{PAPER}"/></g>'
              f'<text x="{X}" y="{Y-r-5}" font-size="15" text-anchor="middle" fill="{INK}" font-weight="bold">N</text>')
    def scalebar(s, X, Y, days, km_per_day=25):
        L = days*km_per_day*s.scale
        s.add(f'<g stroke="{INK}"><line x1="{X}" y1="{Y}" x2="{X+L:.0f}" y2="{Y}" stroke-width="2"/>' +
              ''.join(f'<line x1="{X+L*i/days:.0f}" y1="{Y-5}" x2="{X+L*i/days:.0f}" y2="{Y+5}" stroke-width="1.5"/>' for i in range(days+1)) +
              f'</g><text x="{X+L/2:.0f}" y="{Y+20}" font-size="13" text-anchor="middle" fill="{INK}" font-style="italic">{days} days on foot or by cart (a day ≈ {km_per_day} km)</text>')
    def legend(s, X, Y):
        s.add(f'<rect x="{X}" y="{Y}" width="250" height="62" fill="{PAPER}" stroke="{INK}" stroke-width="1"/>'
              f'<text x="{X+12}" y="{Y+24}" font-size="14" fill="{INK}">Upright black: in the docs or your words</text>'
              f'<text x="{X+12}" y="{Y+48}" font-size="14" fill="{GUESS}" font-style="italic">Rust italic, "?": Claude\'s guess</text>')

def kashubia(m, x0, x1, y0, y1, avoid, seed, n_dense, n_sparse, n_lakes, big=1.0, road_y=0):
    """rk, 2026-12-15: Kolradia is Kashubia: lakes aplenty (none over a fifth of Our Lake), dense forest wherever
    humans and dwarves haven't cleared it; south of the old road the dwarves cut it, so it is sparse there."""
    rr = random.Random(seed)
    def free(x, y, pad): return not any(ax0-pad < x < ax1+pad and ay0-pad < y < ay1+pad for ax0, ax1, ay0, ay1 in avoid)
    blobs = []
    for _ in range(n_dense*40):
        if len(blobs) >= n_dense: break
        x, y = rr.uniform(x0, x1), rr.uniform(y0, min(y1, road_y-6)); rx = rr.uniform(10, 26)*big
        if free(x, y, rx*.3): blobs.append((x, y, rx, rx*rr.uniform(.5, .9)))
    sparse = []
    for _ in range(n_sparse*6):
        if len(sparse) >= n_sparse: break
        x, y = rr.uniform(x0, x1), rr.uniform(max(y0, road_y+6), y1); rx = rr.uniform(2, 6)*big
        if free(x, y, rx): sparse.append((x, y, rx, rx*rr.uniform(.5, .9)))
    for (x, y, rx, ry) in blobs:
        m.area(wobbly_ring(x, y, 1, 14, .2, rr.randint(0, 999))[:-1] and [(x+rx*(px-x), y+ry*(py-y)) for px, py in wobbly_ring(x, y, 1, 14, .22, rr.randint(0, 999))[:-1]],
               '#cfd6a8', stroke='#5d6b3a', sw=.8, amp=.5)
        m.trees(x, y, rx*.8, ry*.8, int(rx*ry*m.scale*m.scale/90)+3, 3 if m.scale < 3 else 4)
    for (x, y, rx, ry) in sparse:
        m.trees(x, y, rx, ry, int(rx*ry*m.scale*m.scale/400)+2, 3 if m.scale < 3 else 4)
    lakes = 0
    for _ in range(n_lakes*6):
        if lakes >= n_lakes: break
        x, y = rr.uniform(x0, x1), rr.uniform(y0, y1); rx = rr.uniform(1.2, 7)*min(1, big*1.4); ry = rx*rr.uniform(.35, .8)
        if not free(x, y, rx): continue
        a = rr.uniform(0, 3.14)
        pts = [(x + rx*math.cos(t)*math.cos(a) - ry*math.sin(t)*math.sin(a)*(1+rr.uniform(-.2, .2)),
                y + rx*math.cos(t)*math.sin(a) + ry*math.sin(t)*math.cos(a)*(1+rr.uniform(-.2, .2))) for t in [i*6.283/12 for i in range(12)]]
        m.area(pts, WATER, stroke=WLINE, sw=1, amp=.4); lakes += 1

def wobbly_ring(cx, cy, r, n=40, jitter=0.06, seed=1, arc=(0, 360)):
    rr = random.Random(seed); a0, a1 = arc
    return [(cx + r*(1+rr.uniform(-jitter, jitter))*math.cos(math.radians(a)), cy + r*(1+rr.uniform(-jitter, jitter))*math.sin(math.radians(a)))
            for a in [a0 + (a1-a0)*i/n for i in range(n+1)]]

# Shared geography (km). Sea north and east, kingdom between; the coast is a guess but for "the City on the shore, NE".
# rk, 2026-12-15: the sea is east only. A thin strip of land (think Hel) parts the lake from the sea: the crushed
# mountains, which the dwarves made into a road full of tunnels. Its north end goes from cliffs to gentler land: the City.
COAST = [(92,-260),(86,-150),(76,-100),(68,-78),(63,-66),(61,-52),(60,-38),(59,-24),(58.5,-10),(58.5,4),(58.5,18),
         (60,30),(66,44),(74,60),(84,80),(98,105),(115,140),(130,200),(140,260)]
SEA = COAST + [(400,260),(400,-400),(92,-400)]
CITY = (57,-64)
# rk, 2026-12-21: a river comes in from the north-west; the City lies on its outlet, with four bridges, drawn bigger
# than scale (rule of cool)
# rk, 2026-12-21: the Kolra after the lower Vistula: a broad lowland river that meanders and widens downstream, fed
# by tributaries, splitting near the sea into a delta of flat fenland behind dikes (like Zulawy); the City sits on
# one arm (as Gdansk does on the Dead Vistula and the Motlawa)
def _meander(pts, amp, per, seed):
    rr = random.Random(seed); out = []
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx-ax, by-ay); nx, ny = -(by-ay)/L, (bx-ax)/L; k = max(2, int(L/1.5))
        for j in range(k):
            t = j/k; ph = (len(out))*1.5/per*6.283
            a = amp*(math.sin(ph) + .4*math.sin(ph*2.3 + rr.random()))
            out.append((ax+(bx-ax)*t + nx*a, ay+(by-ay)*t + ny*a))
    return out + [pts[-1]]
FORK = (36,-88)
KOLRA = _meander([(-70,-235),(-52,-200),(-36,-170),(-14,-146),(6,-124),(22,-104),FORK], 2.6, 9, 3)
KOLRA_TRIBS = [_meander([(-110,-140),(-80,-148),(-50,-160),(-30,-163)], 1.6, 7, 4),     # from the west, the lake country
               _meander([(-60,-100),(-35,-112),(-12,-128),(0,-131)], 1.4, 6, 5),        # from the south-west
               _meander([(-5,-215),(0,-185),(-6,-160),(-14,-147)], 1.4, 6, 6)]          # from the north
CITY_ARM = [FORK,(42,-80),(52,-71),(63,-63.8)]
DELTA_ARMS = [_meander([FORK,(48,-92),(60,-93),(71.5,-92)], .8, 5, 7),
              _meander([FORK,(42,-100),(56,-106),(78.5,-106)], .8, 5, 8)]
DELTA = [FORK,(40,-104),(52,-110),(74.5,-110),(73,-100),(68.5,-86),(65.5,-78),(62,-71),(58,-72),(44,-80)]
def draw_kolra(m, big):
    m.area(DELTA, '#dfe6c8', stroke='#9fb27a', sw=.8, amp=.4, dash='3 3')
    if big:
        rr = random.Random(12)
        for _ in range(40):   # fen fields behind dikes
            x, y = rr.uniform(40, 74), rr.uniform(-108, -82)
            X, Y = m.P(x, y); m.add(f'<rect x="{X-5:.0f}" y="{Y-2:.0f}" width="10" height="4" fill="none" stroke="#9fb27a" stroke-width=".7"/>')
    for t in KOLRA_TRIBS: m.line(t, stroke='#6e9aa6', sw=1.6 if big else 1.1, amp=0, step=4)
    n = len(KOLRA)
    for i in range(0, n-1, 3):   # widens downstream
        seg = KOLRA[i:i+4]; w_ = (1.8 + 3.2*i/n) if big else (1.2 + 1.8*i/n)
        m.line(seg, stroke='#6e9aa6', sw=w_, amp=0, step=4)
    for a in DELTA_ARMS: m.line(a, stroke='#6e9aa6', sw=3 if big else 1.8, amp=0, step=4)
CITY_RIVER = KOLRA
def draw_city(m, rx, ry, labels=True):
    cx, cy = 52.5, -69.5
    m.area(wobbly_ring(cx, cy, 1, 24, .08, 5)[:-1] and [(cx + rx*(x-cx), cy + ry*(y-cy)) for x, y in wobbly_ring(cx, cy, 1, 24, .08, 5)[:-1]],
           '#e9dcc0', stroke=INK, sw=2.2 if m.scale > 3 else 1.4, amp=.3)
    rr = random.Random(9)
    for _ in range(int(rx*ry*m.scale*m.scale/22)):
        a = rr.uniform(0, 6.283); d = math.sqrt(rr.random())*.85
        x, y = cx + rx*d*math.cos(a), cy + ry*d*math.sin(a)
        ux, uy = 63-42, -63.8+80; tt = max(0, min(1, ((x-42)*ux + (y+80)*uy)/(ux*ux+uy*uy)))
        if math.hypot(x-42-ux*tt, y+80-uy*tt) < (1.7 if m.scale > 3 else 3): continue
        X, Y = m.P(x, y); w_ = rr.uniform(3, 6); h_ = rr.uniform(2.5, 5)
        m.add(f'<rect x="{X-w_/2:.1f}" y="{Y-h_/2:.1f}" width="{w_:.1f}" height="{h_:.1f}" fill="#c9a77a" stroke="#7a5d3c" stroke-width=".6"/>')
    m.line(CITY_ARM, stroke='#6e9aa6', sw=5 if m.scale > 3 else 2.5, amp=.2, step=6)
    if m.scale > 3:
        # four bridges, square to the river inside the walls
        for t in (.2, .4, .6, .8):
            ax, ay = cx - rx*.95, cy - ry*.95*(-0.05) ; pts = CITY_RIVER[-3:]
            # point along the river between the walls
            (x0, y0), (x1, y1) = (42, -80), (61.5, -64.4)
            x, y = x0 + (x1-x0)*t, y0 + (y1-y0)*t; dx, dy = x1-x0, y1-y0; L = math.hypot(dx, dy); nx, ny = -dy/L, dx/L
            X0, Y0 = m.P(x - nx*1.9, y - ny*1.9); X1, Y1 = m.P(x + nx*1.9, y + ny*1.9)
            m.add(f'<line x1="{X0:.1f}" y1="{Y0:.1f}" x2="{X1:.1f}" y2="{Y1:.1f}" stroke="{INK}" stroke-width="5"/>'
                  f'<line x1="{X0:.1f}" y1="{Y0:.1f}" x2="{X1:.1f}" y2="{Y1:.1f}" stroke="#efe3c6" stroke-width="2.6"/>')
        X, Y = m.P(cx - 4, cy + ry*.42)
        m.add(f'<ellipse cx="{X:.0f}" cy="{Y+5:.0f}" rx="16" ry="7" fill="#d9c79c" stroke="#7a5d3c" stroke-width=".8"/>')
        m.fort(cx - 4, cy + ry*.36, big=True)
        for k in range(3):
            X, Y = m.P(61.8, cy + 1 + k*1.6); m.add(f'<line x1="{X:.0f}" y1="{Y:.0f}" x2="{X+12:.0f}" y2="{Y:.0f}" stroke="{INK}" stroke-width="2"/>')
FERRSTAD = (22,118)
# rk, 2026-12-21: the Cassalan is mostly a mountain river and bends a lot; the land is hilly, so the road winds,
# and passes 3-4 times through natural tunnels by a great cave system of unconnected parts
def cass_x(y):
    t = (y - 26) / (114 - 26); base = 27.4 + (22 - 27.4)*t
    return base + 4.5*math.sin(y/4.2) + 1.8*math.sin(y/1.7 + 1)
CASSALAN = [RIVER_MOUTH_S] + [(cass_x(y), y) for y in range(28, 115)]
def road_x(y):
    off = 3.2 + 4.5*max(0, min(1, (y-56)/6, (80-y)/6))     # leaves the river between y 56 and 80, then rejoins
    return cass_x(y) - off + 1.3*math.sin(y*1.1)
TUNNELS = [40, 50, 89, 103]
CAVES = [[(31,38),(33,41),(30,44)], [(30,54),(32,57)], [(28,84),(25,87),(29,90)], [(27,100),(30,103),(26,106)]]
NORTH_ROAD = [(0,0),(-2,-20),(-3,-40),(2,-56),(20,-62),(40,-64),CITY]
# rk, 2026-12-15: from Ferrstad along the river, leaves it, joins it again, then along the lake shore at some distance
SOUTH_ROAD = [(0,0),(4,8),(10,13),(17,18),(20,26)] + [(road_x(y), y) for y in range(30, 115)] + [FERRSTAD]
SEA_ROAD = [FERRSTAD,(40,108),(58,88),(64,62),(58,40),(55,24),(55,4),(55,-14),(55,-34),(55,-50),CITY]
STRIP = [(55,-8),(55,-4),(55,8),(55,20),(56,30)]
IRON = [(-90,135),(-60,128),(-30,124),(0,120),(30,116),(55,112),(80,110),(105,118)]
FOREST_OUT = [(4,-3),(6,-12),(3,-24),(6,-36),(14,-46),(28,-50),(50,-53),(62,-56),(61.5,-38),(60.5,-24),(59.6,-10),(57,-5),(48,-4),
              (40,-6),(30,-7),(20,-4),(12,-3)]
FOREST_IN = [(14,-14),(13,-26),(18,-37),(30,-41),(43,-39),(57,-34),(57.5,-20),(54,-12),(40,-14),(28,-15),(20,-12)]
HEART = [(20,-20),(21,-29),(29,-34),(39,-33),(44,-26),(40,-20),(30,-19)]

def lake(m): m.area(LAKE, 'url(#wv)', sw=1.6, amp=.8, step=8)

# ---------- the lands round the lake ----------
r = Map(-95, -110, 135, 150, 4.2, '', 7)
r.area(SEA, 'url(#wv)', amp=2, step=12)
r.text(100, -40, 'THE GREAT SEA', 22, spacing=4, rot=90)
# forest north of the lake, to the cliffs: a dark swamp round it W, S and N, a sunny heart in the middle
r.area(FOREST_OUT, '#a9ae8a', stroke='#3f4a2a', sw=1.4, amp=1)
r.tufts(5, -48, 53, -4, 160, col='#4d5636')
r.area(FOREST_IN, '#cfd6a8', stroke='#5d6b3a', sw=1.2, amp=1)
r.trees(33, -27, 17, 11, 170)
r.area(HEART, '#f2eaa0', stroke='#b5a23a', sw=1, amp=.8, op=.9)
X, Y = r.P(31, -27); r.add(f'<circle cx="{X:.0f}" cy="{Y:.0f}" r="9" fill="#f7d94a" stroke="#b5902a"/>')
r.text(31, -21, 'the sunny heart: lush, peaceful,', 11, italic=True)
r.text(31, -18.5, 'every day sunny', 11, italic=True)
r.text(30, -44, 'the dark swamp, never fully daytime', 12, italic=True, col='#2f3a1f')
r.text(30, -36.5, 'THE FOREST', 13, spacing=2)
r.text(9, -30, 'dark swamp', 11, italic=True, rot=-90, col='#2f3a1f')
r.text(12, -7, 'the Swamp', 12, weight='bold')
r.fort(44, -26); r.text(44, -31.5, 'a Mage Tower', 12, weight='bold'); r.text(44, -29, 'one of a network, elven leftovers', 10, italic=True)
r.text(65, -36, 'the forest runs to the sea: cliff forests', 10, italic=True, rot=90)
# kingdom fields between forest and sea
r.fields(-90, -105, 50, -70, 70); r.fields(-90, -60, -12, -10, 30); r.fields(-90, -40, -20, 40, 30)
kashubia(r, -95, 50, -108, 150, [(5,30,-112,-95),(18,45,-104,-80),(32,70,-92,-52),(-27,27,-27,27),(-8,62,-56,42),(-8,140,40,150),(-95,-30,-100,-80),(-100,-20,24,40),(-100,140,92,150),(-75,-10,52,70)], 16, 10, 14, 12, .45)
r.text(-45, -90, 'KOLRADIA, the human kingdom', 17, spacing=2)
r.text(-45, -85, '(a placeholder name), to the north', 12, italic=True)
# farm rings round the town
for i, rad in enumerate([6, 12, 18, 25]):
    r.line(wobbly_ring(0, 0, rad, 50, .05, 10+i, (95, 265)), stroke='#9a7c48', sw=1, dash='5 5', amp=.5)
for i, (rad, t) in enumerate([(3.5, '1 orchards, gardens, hens'), (9, '2 fowl, potatoes'), (15, '3 sheep, goats, horse ranch'), (21.5, '4 rye, oats, pasture')]):
    r.text(-rad-.5, 38 - i*0.0 + (i*0) + 0, '', 1)
labels = [(-4.5, 7.5, '1'), (-9.5, 11, '2'), (-15, 15, '3'), (-21, 18.5, '4')]
for x, y, t in labels: r.text(x, y, t, 12, col='#7a5d2c')
r.text(-40, 30, 'the farm rings, a day\'s walk deep', 12, italic=True, col='#7a5d2c')
r.text(-40, 34, '1 orchards, hens · 2 fowl, potatoes', 11, col='#7a5d2c')
r.text(-40, 37.5, '3 sheep, goats, horse ranch · 4 rye, oats', 11, col='#7a5d2c')
# lake district ponds
pr = random.Random(3)
for (cx, cy, rad) in [(-12,-14,1.6),(-20,-6,1.2),(-28,8,2),(-8,26,1.3),(-24,22,1.5),(-34,-12,1.1),(-16,40,1.4),(6,32,1),(-38,26,1),(-30,-24,1.3)]:
    r.area(wobbly_ring(cx, cy, rad, 10, .25, pr.randint(0, 99))[:-1], WATER, stroke=WLINE, sw=1, amp=.5)
r.text(-38, -24, 'small ponds of the lake district (ducks, geese)', 11, italic=True)
# the lake
lake(r)
r.broken(STRIP, 9, 10)
for (x, y) in []:
    X, Y = r.P(x, y); r.add(f'<path d="M{X-4:.0f} {Y-8:.0f} l6 4 l-3 5 l6 4" stroke="{INK}" stroke-width="1.4" fill="none"/>')
r.text(64, 16, 'the crushed mountains: a thin strip', 12, italic=True, rot=90)
r.text(68, 16, 'between lake and sea (think Hel)', 11, italic=True, rot=90)
r.text(70, -38, 'cliffs', 11, italic=True, rot=90)
r.text(70, -56, 'gentler', 11, italic=True)
r.text(31, 3.8, 'THE LAKE', 22, spacing=5)
r.text(44, 12, 'once the elven valley;', 11, italic=True); r.text(44, 15, '"bottomless"', 11, italic=True)
r.text(44, 18.5, 'drowned elven capital here?', 10, guess=True)
# rivers and roads
r.line(CASSALAN, stroke='#6e9aa6', sw=3.2, amp=.15, step=5)
r.text(31, 84, 'the Cassalan', 13, italic=True, rot=-82)
r.line(NORTH_ROAD, stroke='#7a5d2c', sw=2.2, dash='9 5')
r.line(SOUTH_ROAD, stroke='#7a5d2c', sw=2.2, dash='9 5', amp=.2, step=6)
for y in TUNNELS:   # a natural tunnel: the road goes under the rock
    x = road_x(y); X, Y = r.P(x, y)
    r.add(f'<path d="M{X-9:.0f} {Y+5:.0f} Q{X:.0f} {Y-11:.0f} {X+9:.0f} {Y+5:.0f}" fill="#8b7a62" stroke="{INK}" stroke-width="1.3"/>'
          f'<path d="M{X-4:.0f} {Y+5:.0f} Q{X:.0f} {Y-3:.0f} {X+4:.0f} {Y+5:.0f}" fill="#2a2018"/>')
for group in CAVES:  # cave mouths, each group its own system, none joined
    for (x, y) in group:
        X, Y = r.P(x, y); r.add(f'<path d="M{X-4:.0f} {Y+3:.0f} Q{X:.0f} {Y-6:.0f} {X+4:.0f} {Y+3:.0f} Z" fill="#2a2018" stroke="{INK}" stroke-width=".8"/>')
    gx = sum(p[0] for p in group)/len(group); gy = sum(p[1] for p in group)/len(group)
    X, Y = r.P(gx, gy); r.add(f'<ellipse cx="{X:.0f}" cy="{Y:.0f}" rx="{22 if len(group) > 2 else 17}" ry="{20 if len(group) > 2 else 14}" fill="none" stroke="#5a4a3a" stroke-width=".9" stroke-dasharray="2 3"/>')
r.text(36, 62, 'the caves: a massive system', 11, italic=True, anchor='start')
r.text(36, 65, 'of unconnected parts', 11, italic=True, anchor='start')
r.text(13, 95, 'natural tunnels (4)', 11, italic=True, anchor='end')
r.text(-6, -32, 'road north, round the swamp', 12, rot=-90)
r.text(15.5, 84, 'the caravans\' road to Ferrstad', 11, rot=-80)
r.line([(0,0),(-25,1),(-55,-1),(-95,0)], stroke='#7a5d2c', sw=3, dash='12 5')
r.text(-62, 5.5, 'the Old Road (elven) → the Breadbasket (6 days),', 12)
r.text(-62, 9, 'the King\'s Gate and the forts (12), the Wildlands (20)', 12)
# rk, 2026-12-15: the old elven road runs from the inn straight into the lake, toward the drowned capital
r.line([(0,0),(6,0.3),(13,0),(20,1),(28,2.5),(36,6),(42,11)], stroke='#8a7a5a', sw=2, dash='3 4', op=.8)
r.text(17, -1.2, 'the Old Road, on under the water', 10, italic=True)
# Sea Road (tunnels through the strip) and zone rouge
ROUGE = [(53.5,-40),(57,-40),(57,30),(66,60),(60,92),(44,112),(38,106),(54,86),(60,62),(53.5,32)]
r.area(ROUGE, 'url(#rouge)', stroke='#b5452e', sw=1, dash='4 3')
r.line(SEA_ROAD, stroke='#5a4a3a', sw=2.2, dash='2 4')
r.text(78, 78, 'the dwarves\' Sea Road', 13, rot=-70)
r.text(84, 76, 'tunnels through the strip, now unusable;', 11, italic=True, rot=-70, col='#8f3a22')
r.text(89, 74, 'a magical zone rouge ("war is Hel")', 11, italic=True, rot=-70, col='#8f3a22')
r.text(76, 98, 'where the war', 11, italic=True, col='#8f3a22'); r.text(76, 101.5, 'with Ferrstad was fought', 11, italic=True, col='#8f3a22')
# Iron Mountains and Ferrstad
for (x0, x1) in [(-8, 4), (38, 47)]:
    for k in range(14):
        y = 40 + k*5 + r.rnd.uniform(-2, 2); x = r.rnd.uniform(x0, x1)
        r.mountains([(x, y)], 11, 1, op=.75)
r.text(-10, 62, 'mountains along the Cassalan', 11, italic=True, rot=-85)
r.mountains(IRON, 13, 13); r.mountains([(-80,145),(-40,140),(0,138),(40,134),(80,130),(110,138)], 12, 14, op=.7)
r.mountains([(20,112)], 20, 1)
r.dot(*FERRSTAD, 5); r.text(FERRSTAD[0]-4, FERRSTAD[1]-6, 'FERRSTAD', 15, anchor='end', weight='bold', spacing=1)
r.text(FERRSTAD[0]-4, FERRSTAD[1]-2, 'inside Eisernberg, 5 days', 11, anchor='end', italic=True)
r.text(-50, 125, 'THE IRON MOUNTAINS', 15, spacing=3)
r.text(30, 107, 'the Cassalan springs underground here', 11, italic=True)
# the City
draw_kolra(r, True)
draw_city(r, 14, 10)
r.text(37, -66, 'THE CITY', 15, weight='bold', spacing=1, anchor='end')
r.text(37, -62.5, 'port, castle on a hill, four bridges, 4 days', 11, italic=True, anchor='end')
r.text(12, -116, 'the Kolra', 13, italic=True, rot=45)
r.text(60, -100, 'the Kolra delta: fen fields behind dikes', 10, italic=True)
# the town
r.dot(0, 0, 6); r.text(-3, -8.5, 'THE OLD CROSSROADS', 14, weight='bold', anchor='end')
r.text(-3, -5, 'the inn, the linden, the well', 11, italic=True, anchor='end')
r.text(-30, 52, 'the Territories (the kingdom\'s, in name)', 12, italic=True)
# spots: letters by the dots, a key in the empty land south-east of the lake
SPOTS = [(2.3,0.2,'a','reedy shore'),(9.6,5.5,'b','still water'),(12.3,-5.5,'c','swamp'),(19.5,14,'d','river mouth'),(27.5,20,'e','lower river'),(27.3,26.5,'f','upper river'),
         (31,11,'g','rocky shore'),(33,5,'h','open water'),(43.9,8.4,'i','deep water'),(45.5,-24,'j','the Mage Tower pools')]
for (x, y, k, t) in SPOTS:
    r.dot(x, y, 2.6, '#2d6b6b'); r.text(x+1.6, y-0.8, k, 11, anchor='start', col='#2d6b6b', weight='bold')
r.text(22, 30, 'Fishing spots, placed as on the in-game map:', 11, anchor='start', col='#2d6b6b')
for i, (x, y, k, t) in enumerate(SPOTS):
    r.text(24 + (i//5)*16, 34 + (i%5)*3.6, f'{k}  {t}', 11, anchor='start', col='#2d6b6b')
r.compass(r.W-60, r.H-80); r.scalebar(30, r.H-40, 2); r.legend(r.W-330, r.H-150)
r.add(f'<text x="30" y="36" font-size="22" fill="{INK}">The lands round the lake</text>'
      f'<text x="30" y="56" font-size="13" fill="{GUESS}" font-style="italic">Claude\'s first draft, 2026-12-15, v4 with rk\'s corrections. The lake is your in-game map\'s outline.</text>')
open(f'{OUT}/lake-lands.svg', 'w').write(r.svg())

# ---------- the wide world ----------
w = Map(-640, -200, 170, 230, 1.55, '', 11)
w.area(SEA, 'url(#wv)', amp=2, step=12)
w.text(120, -120, 'THE GREAT SEA', 18, spacing=3, rot=90)
# Wildlands steppe (west of the forts) and dry country
w.tufts(-640, -110, -325, 200, 400)
w.text(-500, -40, 'THE WILDLANDS', 24, spacing=5)
w.text(-500, -26, 'steppe of the orc nomads and the Wild Folk; ~20 days', 13, italic=True)
w.text(-500, -12, 'drier the further west; wheat and rice from here', 12, italic=True)
w.text(-560, 40, 'the Grasslands, the steppe\'s grassy heart', 13, italic=True)
for (x, y) in [(-470,20),(-455,28),(-480,32),(-540,-70),(-528,-64),(-420,110),(-408,104)]:
    X, Y = w.P(x, y); w.add(f'<path d="M{X-6:.1f} {Y+4:.1f} Q{X:.1f} {Y-9:.1f} {X+6:.1f} {Y+4:.1f} Z" fill="#efe0bd" stroke="{INK}" stroke-width="1"/>')
w.text(-470, 46, 'yurts', 11, italic=True)
# the fort line
FORTS = [(-298,-60),(-303,-25),(-300,0),(-296,40),(-302,80),(-299,120),(-300,160)]
w.line([(x, y) for x, y in FORTS], stroke=INK, sw=1, dash='2 6', op=.6)
for f in FORTS: w.fort(*f, big=(f == (-300, 0)))
w.text(-292, -78, 'THE LINE OF FORTS AND OUTPOSTS', 13, spacing=1, anchor='start')
w.text(-288, -14, 'THE KING\'S GATE, the keep, ~12 days', 12, anchor='start', weight='bold')
w.text(-288, -6, 'the list comes from here', 11, anchor='start', italic=True)
# rk, 2026-12-15: one place, not two: the forgotten penal fort at the line's north end, on the Wild Folk's side, rumoured to be a city now
w.fort(-303, -158, big=True); w.fort(-297, -154)
w.text(-316, -145, 'the forgotten penal fort, on the Wild Folk\'s side;', 11, anchor='end')
w.text(-316, -136, 'rumour: grown into a whole city', 11, anchor='end', italic=True)
# Breadbasket
w.fields(-285, -95, -40, 150, 150, 11); w.fields(-280, -190, 60, -100, 35, 11); w.fields(-30, -95, 55, -60, 15, 11)
kashubia(w, -290, 70, -195, 155, [(-75,-25,-205,-150),(-35,15,-165,-110),(5,70,-125,-52),(-12,65,-60,40),(-60,160,95,230),(-310,-285,-200,200),(-240,-80,-48,-12),(-170,-30,-145,-115),(-305,-165,-95,-62),(-300,-215,-28,2),(-70,40,-185,-168),(-5,62,-78,-60)], 7, 110, 30, 55, .6)
w.text(-60, -175, 'lakes aplenty, none over a fifth of Our Lake; dense forest where not cleared', 11, italic=True)
w.text(-120, 60, 'south of the old road the dwarves cut the forests: sparse', 11, italic=True)
w.text(-160, -40, 'THE BREADBASKET', 20, spacing=4)
w.text(-160, -28, 'the kingdom\'s grain and livestock; ~6 days', 12, italic=True)
w.text(-160, -18, 'settlers, the horse rancher\'s dealings', 12, guess=True)
# kingdom label in the north strip
w.text(-100, -135, 'KOLRADIA', 18, spacing=6)
w.text(-100, -125, 'the human kingdom, north; its Territories reach the lake', 11, italic=True)
# the west road
w.line([(0,0),(-100,2),(-200,-2),(-300,0),(-420,-4),(-560,6),(-640,0)], stroke='#7a5d2c', sw=2.6, dash='12 5')
w.text(-150, 9, 'the Old Road: the ancient elven west road, practically indestructible', 12)

# forest, lake, mountains
w.area(FOREST_OUT, '#a9ae8a', stroke='#3f4a2a', sw=1, amp=.5); w.area(FOREST_IN, '#cfd6a8', stroke='#5d6b3a', sw=.8, amp=.5); w.area(HEART, '#f2eaa0', stroke='#b5a23a', sw=.8, amp=.4)
lake(w)
w.broken(STRIP, 6, 9)
w.line(CASSALAN, stroke='#6e9aa6', sw=2.2, amp=.1, step=4)
w.line(NORTH_ROAD, stroke='#7a5d2c', sw=1.8, dash='7 4'); w.line(SOUTH_ROAD, stroke='#7a5d2c', sw=1.8, dash='7 4')
w.area(ROUGE, 'url(#rouge)', stroke='#b5452e', sw=1, dash='4 3')
w.line(SEA_ROAD, stroke='#5a4a3a', sw=1.8, dash='2 4')
w.text(128, 40, 'the ruined Sea Road', 12, italic=True, rot=72, col='#8f3a22')
w.mountains(IRON + [(130,128),(160,140)], 11, 14); w.mountains([(-160,175),(-100,160),(-60,150),(0,150),(60,148),(120,160)], 10, 16, op=.6)
# rk, 2026-12-15: the Iron Mountains wall off the south, then turn sharply north between the Breadbasket and the
# Wildlands (our not-Urals): WoW-style borders between zones, a little hidden
SOUTH_WALL = [(-60,160),(-120,168),(-180,172),(-240,176),(-300,182)]
w.mountains(SOUTH_WALL, 11, 14); w.mountains([(-80,190),(-160,195),(-240,198),(-310,198)], 10, 16, op=.6)
# rk, 2026-12-15: the northward arm is not dense: valleys and long flat stretches, on the same line as the forts
TURN = [(-345,170),(-300,178)]
rt = random.Random(21)
for yc, n in [(150, 5), (130, 3), (100, 4), (62, 3), (24, 2), (-42, 4), (-82, 3), (-112, 4), (-135, 2), (-180, 3)]:
    for k in range(n):
        w.mountains([(-300 + rt.uniform(-14, 14), yc + rt.uniform(-9, 9))], rt.uniform(9, 13), 1, op=rt.choice([1, 1, .7]))
w.text(-322, 85, 'the Iron Mountains turn north: valleys and long flats', 11, italic=True, rot=-90)
w.text(-150, 188, 'THE IRON MOUNTAINS', 15, spacing=3)
w.dot(*FERRSTAD, 5); w.text(FERRSTAD[0]+8, FERRSTAD[1]+14, 'FERRSTAD', 14, weight='bold', anchor='start')
draw_kolra(w, False)
draw_city(w, 8, 6)
w.text(-40, -165, 'the Kolra', 12, italic=True, rot=52)
w.text(CITY[0]-18, CITY[1]-4, 'THE CITY', 14, weight='bold', anchor='end')
w.dot(0, 0, 5); w.text(-8, -10, 'the Old Crossroads', 13, weight='bold', anchor='end')
w.text(30, 20, 'the lake', 12, italic=True)
# the pilgrimage
w.line([(-470,30),(-380,30),(-300,20),(-200,22),(-100,15),(-20,6)], stroke='#b03a2e', sw=1.6, dash='1 5', op=.9)
w.text(-240, 34, 'the blood-moon pilgrimage east, to bathe in the lake', 12, col='#b03a2e', italic=True)
w.text(-520, -105, 'the Mainland: this whole continent', 12, italic=True)
w.compass(w.W-60, w.H-90); w.scalebar(30, w.H-40, 10); w.legend(30, w.H-130)
w.add(f'<text x="30" y="36" font-size="22" fill="{INK}">The wider world (north up)</text>'
      f'<text x="30" y="56" font-size="13" fill="{GUESS}" font-style="italic">Claude\'s first draft, 2026-12-15, v4 with rk\'s corrections. Distances from homes.json: City 4 days, Ferrstad 5, Breadbasket 6, forts 12, Wildlands 20.</text>')
open(f'{OUT}/world.svg', 'w').write(w.svg())
print(r.W, r.H, w.W, w.H)
