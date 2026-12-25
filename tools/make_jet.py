"""用 Blender 建出壓制防空關卡的模型，存成 assets/models/jet.blend：
hornet（F/A-18）、harm（反輻射飛彈）、mast 和 dish（防空陣地的雷達天線，dish 會轉）。

blender -b --factory-startup -P tools/make_jet.py
blender -b assets/models/jet.blend -P tools/export_models.py

會覆蓋 jet.blend。座標和 make_models.py 相同：公尺，+x 右、+y 上、-z 前，原點就是遊戲裡的原點。
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from modelkit import *

random.seed(18)
SKINJ = shaded('jet skin', .5)
RADOME = mat('radome red', '#d3202b', .3)
GLASS = mat('canopy', '#2b3d57', .06, .35)
FRAME = mat('canopy frame', '#6d7783', .5)
HOT = mat('nozzle', '#3a3c42', .42, .85)
DARK = mat('duct', '#0c0d11', .9)
PALE = mat('missile white', '#e9ebea', .35)
GREYM = mat('missile grey', '#7f8892', .45)
TOP, SIDE_, LOW = lin('#76828f'), lin('#8d98a4'), lin('#b9c2cb')


def paint(p, n):  # 上深下淺的雙色灰，加一點不規則的髒污
    c = mixc(LOW, SIDE_, smo(-.55, .0, n.y))
    c = mixc(c, TOP, smo(.15, .6, n.y) * smo(-.35, .1, noise.noise(p * .55) + .25))
    k = 1 + noise.noise(p * 2.3) * .07
    return [x * k for x in c]


def ring(x, y, z, w, h, e=2.2, n=24):  # 超橢圓截面，e 越大越方
    f = lambda t: math.copysign(abs(t) ** (2 / e), t)
    return [V((x + f(cos(a)) * w, y + f(sin(a)) * h, z)) for a in (tau * k / n for k in range(n))]


def blade(sec, rows, chords=(0, .06, .22, .5, .8, 1), t=.045):
    """翼面：sec 是由根到梢的 (前緣點, 後緣點)，厚度往外遞減；up 是厚度方向"""
    (a0, b0), (a1, b1) = sec
    a0, b0, a1, b1 = map(V, (a0, b0, a1, b1))
    up = (b0 - a0).cross(a1 - a0).normalized()
    R = []
    for i in range(rows + 1):
        q = i / rows
        a, b = a0.lerp(a1, q), b0.lerp(b1, q)
        c = (b - a).length
        th = lambda u: c * t * (1 - .35 * q) * 2.6 * (math.sqrt(u) * .9 * (1 - u) + .02 * (1 - u))
        R.append([a.lerp(b, u) + up * th(u) for u in chords] + [a.lerp(b, u) - up * th(u) for u in reversed(chords[1:-1])])
    return loft(R), len(R[0])


def slab(o, y, t):  # (x, z) 外框拉成薄板
    n = len(o)
    return [V((x, y + s * t / 2, z)) for s in (1, -1) for x, z in o], [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]


def put(name, part, m, smooth=38, color=None, fm=None):
    fixnormals(add(name, *part, m, smooth, color, fm))


def hornet():
    model('hornet')
    S = [(-7.35, -.09, .40, .40), (-6.6, -.03, .53, .54), (-5.6, .03, .65, .70), (-4.4, .07, .73, .82), (-3, .1, .78, .86), (-1.4, .1, .88, .84), (.6, .1, 1.08, .78),
         (2.6, .08, 1.2, .7), (4.6, .03, 1.2, .6), (6.2, -.02, 1.12, .48), (7.2, -.04, .95, .3), (7.6, -.04, .8, .12)]
    put('fuselage', loft([ring(0, y, z, w, h, 2.25) for z, y, w, h in curve(S, 44)]), SKINJ, 50, paint)
    N = [(-8.75, -.17, .02, .02), (-8.6, -.165, .09, .09), (-8.2, -.14, .22, .22), (-7.75, -.115, .33, .33), (-7.35, -.09, .402, .402)]
    put('radome', loft([ring(0, y, z, w, h, 2.1) for z, y, w, h in curve(N, 14)]), RADOME, 60)
    put('pitot', tube([[0, -.17, -9.3, .012], [0, -.17, -8.7, .03]], 0, 6), GREYM)
    # 進氣道與引擎艙
    for s in (-1, 1):
        I = [(-1.35, -.3, .98, .40, .50), (-.6, -.3, 1.0, .44, .54), (1, -.28, .98, .5, .56), (3, -.22, .86, .56, .58), (5, -.14, .68, .58, .57), (6.9, -.08, .6, .55, .55)]
        put('nacelle', loft([ring(s * x, y, z, w, h, 2.9 - i * .035) for i, (z, y, x, w, h) in enumerate(curve(I, 22))]), SKINJ, 50, paint)
        put('duct', loft([ring(s * .98, -.3, z, .34, .44, 3) for z in (-1.37, -1.3)]), DARK, 0)
        put('nozzle', lathe([(.55, 0), (.56, .15), (.53, .6), (.47, 1.05), (.41, 1.35), (.36, 1.35), (.38, .9)], (s * .6, -.08, 6.85), 20, (pi / 2, 0, 0)), HOT, 28)
        put('burner', lathe([(.38, 0), (.38, .03)], (s * .6, -.08, 7.7), 16, (pi / 2, 0, 0)), DARK, 0)
        # 前緣延伸板、主翼、水平尾翼
        o = [(.45, -5.7), (.72, -5.0), (.95, -4.1), (1.2, -3.0), (1.55, -1.9), (1.95, -.95), (2.05, -.2), (2.05, 1.4), (.45, 1.4)]
        put('lex', slab([(s * x, z) for x, z in o], .42, .1), SKINJ, 30, paint)
        (g, k) = blade((((s * 1.0, .40, -.75), (s * 1.0, .40, 3.65)), ((s * 5.7, .16, 1.05), (s * 5.7, .16, 2.8))), 12)
        fm = [1 if i // k >= 11 else 0 for i in range(12 * k)] + [0, 1]
        put('wing', g, [SKINJ, RADOME], 40, paint, fm)
        (g, k) = blade((((s * 1.0, -.08, 5.15), (s * 1.0, -.08, 7.7)), ((s * 3.35, -.16, 7.0), (s * 3.35, -.16, 8.15))), 8)
        put('stab', g, SKINJ, 40, paint)
        # 外傾的垂直尾翼：紅底白條
        r0, r1 = (s * .92, .5), (s * 1.95, 3.15)
        (g, k) = blade((((*r0, 2.55), (*r0, 5.75)), ((*r1, 4.75), (*r1, 6.35))), 14)
        row = [0, 0, 0, 0, 0, 1, 2, 2, 1, 1, 1, 2, 2, 1]
        put('fin', g, [SKINJ, RADOME, PALE], 40, paint, [row[i // k] for i in range(14 * k)] + [0, 1])
        # 掛架、翼尖飛彈
        for x, y, z in ((2.65, .1, 1.2), (3.95, .08, 1.45)):
            put('pylon', box((.12, .42, 1.9), (s * x, y - .02, z + .1), bev=.03), SKINJ, 30, paint)
        put('rail', box((.12, .12, 2.6), (s * 5.76, .16, 1.75), bev=.03), GREYM, 0)
        put('sidewinder', tube([[s * 5.9, .16, -.35, .02], [s * 5.9, .16, -.2, .065], [s * 5.9, .16, .1, .065], [s * 5.9, .16, 2.75, .065]], 0, 10), PALE, 40)
        F = [box((.62, .02, .34), (s * 5.9, .16, z), (0, 0, q)) for z in (.15, 2.55) for q in (pi / 4, -pi / 4)]
        put('sidewinder fins', many(*F), GREYM, 0)
    # 座艙罩
    put('canopy', ball((0, .72, -4.15), (.47, .62, 1.85), 24, 14), GLASS, 180)
    hoop = lambda z, w: tube([[cos(a) * w * 1.02, .72 + sin(a) * w * 1.32, z, .035] for a in (pi * i / 10 for i in range(11))], 0, 6)
    put('canopy frame', many(hoop(-5.05, .413), hoop(-3.2, .404)), FRAME, 40)
    put('spine', loft([ring(0, y, z, w, h, 2) for z, y, w, h in curve([(-3.1, .85, .32, .36), (-2.2, .82, .42, .42), (0, .72, .5, .3), (2.4, .62, .4, .16), (3.6, .55, .2, .05)], 16)]), SKINJ, 60, paint)
    put('nose lights', many(ball((.4, -.1, -6.9), .06, 8, 6)), GLOWW, 0)
    put('tip red', ball((-5.76, .28, 1.1), .09, 8, 6), GLOWR, 0)
    put('tip green', ball((5.76, .28, 1.1), .09, 8, 6), GLOWG, 0)


def harm():
    model('harm')
    put('body', tube([[0, 0, -1.55, .127], [0, 0, 2.08, .127]], 0, 16), PALE, 40)
    put('seeker', lathe([(.127, 0), (.12, .2), (.085, .4), (.035, .53), (.005, .56)], (0, 0, -1.55), 16, (-pi / 2, 0, 0)), RADOME, 50)
    put('bands', many(*[lathe([(.13, 0), (.131, .1)], (0, 0, z), 16, (pi / 2, 0, 0)) for z in (-1.2, -.95, 1.2)]), RADOME, 0)
    P = []
    for k in range(4):
        M = Matrix.Rotation(tau * k / 4 + pi / 4, 3, 'Z')
        for o in ([(.1, -.75), (.3, -.25), (.56, .1), (.56, .25), (.1, .45)], [(.1, 1.55), (.36, 1.8), (.36, 2.06), (.1, 2.06)]):
            n = len(o)
            P.append(([M @ V((r, s * .012, z)) for s in (1, -1) for r, z in o], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]))
    for p in P:
        put('fins', p, GREYM, 0)
    put('tail', lathe([(.1, 0), (.1, .02)], (0, 0, 2.08), 14, (pi / 2, 0, 0)), DARK, 0)


def radar():
    model('mast')
    put('base', many(box((5, 1.6, 5), (0, .6, 0), bev=.15), box((3.2, 1.6, 3.2), (0, 2, 0), bev=.12)), GREEN, 30)
    L = []
    for i in range(4):
        a, b = [(x * 1.2, z * 1.2) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1))][i], [(x * .5, z * .5) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        L.append(tube([[a[0], 2.6, a[1], .13], [b[i][0], 11.4, b[i][1], .1]], 0, 6))
        for j in range(5):
            y0, y1 = 2.8 + j * 1.7, 4.5 + j * 1.7
            k0, k1 = 1.2 - .7 * (y0 - 2.6) / 8.8, 1.2 - .7 * (y1 - 2.6) / 8.8
            c, d = ((1, 1), (-1, 1), (-1, -1), (1, -1))[i], ((1, 1), (-1, 1), (-1, -1), (1, -1))[(i + 1) % 4]
            L.append(tube([[c[0] * k0, y0, c[1] * k0, .06], [d[0] * k1, y1, d[1] * k1, .06]], 0, 5))
    put('lattice', many(*L), STEEL, 0)
    put('head', lathe([(.8, 0), (.8, .5), (.5, .8)], (0, 11.3, 0), 14), REDG, 30)
    put('snow', many(ball((0, 1.5, 2.2), (2.2, .35, .5), 12, 6), ball((-1.9, 1.5, 0), (.5, .4, 2.1), 12, 6)), SNOWM, 180)
    # 天線：原點在轉軸，朝 -z 看
    model('dish')
    f = lambda u, v: V(((u - .5) * 7.2 * (1 - .22 * (2 * v - 1) ** 4), 1.9 + (v - .5) * 3.8 * (1 - .3 * abs(2 * u - 1) ** 3), -1.5 * (2 * u - 1) ** 2 - .55 * (2 * v - 1) ** 2))
    g, h = grid(f, 14, 8)
    back = [V(p) + V((0, 0, .14)) for p in g]
    put('dish', (g, h), WHITE, 180)
    put('dish back', (back, [tuple(reversed(q)) for q in h]), REDG, 180)
    e = [f(i / 14, 0) for i in range(15)] + [f(1, j / 8) for j in range(1, 9)] + [f(1 - i / 14, 1) for i in range(1, 15)] + [f(0, 1 - j / 8) for j in range(1, 8)]
    put('rim', tube([[p.x, p.y, p.z + .07, .11] for p in e], 0, 6, closed=True), STEEL, 0)
    put('feed', many(tube([[0, .1, 0, .1], [0, .3, -2.0, .08], [0, 1.7, -2.9, .08]], 8, 6), box((.8, .4, .5), (0, 1.8, -2.9), bev=.06), box((.9, 1.6, .7), (0, .7, .4), bev=.08)), GOLD, 30)


for fn in (hornet, harm, radar):
    fn()
save('jet.blend')
