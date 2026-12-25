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
GLARE = mat('anti glare', '#23272d', .85)
DUCTW = mat('duct wall', '#4d545c', .7)
EMBER = mat('flameholder', '#8a3a1c', .5, .4)
SEAM = mat('panel seam', '#5b6672', .7)
NAVYB = mat('marking navy', '#26334a', .55)
GLOWF = mat('formation light', '#a9c98a', .5)
TOP, SIDE_, LOW = lin('#76828f'), lin('#8d98a4'), lin('#b9c2cb')


def paint(p, n):  # 上深下淺的雙色灰，加一點不規則的髒污
    c = mixc(LOW, SIDE_, smo(-.55, .0, n.y))
    c = mixc(c, TOP, smo(.15, .6, n.y) * smo(-.35, .1, noise.noise(p * .55) + .25))
    c = mixc(c, lin('#5d6670'), smo(5.6, 7.3, p.z) * smo(1.3, .9, abs(p.x)) * .6)  # 引擎後段的煙燻
    k = 1 + noise.noise(p * 2.3) * .07
    return [x * k for x in c]


def ring(x, y, z, w, h, e=2.2, n=24):  # 超橢圓截面，e 越大越方
    f = lambda t: math.copysign(abs(t) ** (2 / e), t)
    return [V((x + f(cos(a)) * w, y + f(sin(a)) * h, z)) for a in (tau * k / n for k in range(n))]


def put(name, part, m, smooth=38, color=None, fm=None):
    ob = add(name, *part, m, smooth, None, fm)
    fixnormals(ob)
    if color:  # 顏色看法線方向，要等法線校正好才上
        finish(ob, smooth, color)


def foil(sec, t, m, name, rows=6, fm=None, chords=(0, .02, .07, .18, .35, .55, .78, 1)):
    """翼面：sec 是由根到梢的 (前緣點, 後緣點, 厚度比例)，相鄰兩站之間再細分 rows 段"""
    R = []
    for i, ((a0, b0, k0), (a1, b1, k1)) in enumerate(zip(sec, sec[1:])):
        a0, b0, a1, b1 = map(V, (a0, b0, a1, b1))
        n = 1 if (a1 - a0).length < .3 else rows
        for j in range(n + (i == len(sec) - 2)):
            q = j / n
            R.append((a0.lerp(a1, q), b0.lerp(b1, q), k0 + (k1 - k0) * q))
    up = (R[0][1] - R[0][0]).cross(R[-1][0] - R[0][0]).normalized()
    th = lambda u: t * 2.6 * (math.sqrt(u) * .9 * (1 - u) + .012)
    G = [[a.lerp(b, u) + up * th(u) * k for u in chords] + [a.lerp(b, u) - up * th(u) * k for u in reversed(chords[1:])] for a, b, k in R]
    k = len(G[0])
    n = (len(G) - 1) * k
    far = R[-1][0][1] - R[0][0][1]
    at = lambda i: ((R[i][0][1] + R[i + 1][0][1]) / 2 - R[0][0][1]) / far
    put(name, loft(G), m, 32, paint, [fm(at(i // k)) for i in range(n)] + [0, fm(1)] if fm else None)
    return loft(G)


def rquad(c, r, z, rake, k=5):
    """圓角四邊形截面，c 依序是內上、外上、外下、內下；rake 讓下緣比上緣後退"""
    C, o = [V((*p, 0)) for p in c], []
    for i in range(4):
        p, a, b = C[i], (C[i - 1] - C[i]).normalized(), (C[(i + 1) % 4] - C[i]).normalized()
        h = math.acos(max(-1, min(1, a.dot(b)))) / 2
        q, d = p + (a + b).normalized() * r / sin(h), r / math.tan(h)
        u, w = (p + a * d - q), (p + b * d - q)
        for j in range(k + 1):
            e = (u.lerp(w, j / k)).normalized() * r + q
            o.append(V((e.x, e.y, z + rake * (c[0][1] - e.y))))
    return o


def hornet():
    """F/A-18E，尺寸由三視圖量出：機長 18.3、翼展約 13 公尺，機鼻在 z=-9.3，水平尾翼後緣在 z=9"""
    from mathutils.bvhtree import BVHTree
    model('hornet')
    skin = []  # 之後貼標誌和面板線要打在這些表面上

    def body(name, part, m=SKINJ, smooth=50, fm=None):
        skin.append(part)
        put(name, part, m, smooth, paint, fm)

    # 前機身：z, 上緣, 下緣, 半寬, 方度
    S = [(-8.54, .27, -.2, .25, 2), (-7.45, .52, -.33, .42, 2.05), (-6.1, .78, -.37, .53, 2.15), (-4.7, .88, -.38, .58, 2.3), (-3.2, .92, -.38, .62, 2.5), (-1, .92, -.42, .64, 2.7),
         (2, .85, -.5, .62, 2.7), (5, .58, -.5, .5, 2.5), (7.1, .36, -.3, .22, 2.2)]
    R = [ring(0, (a + b) / 2, z, w, (a - b) / 2, e, 40) for z, a, b, w, e in curve(S, 56)]
    body('fuselage', loft(R))
    N = [(-9.3, 0, 0, .004), (-9.22, .035, -.03, .035), (-9.0, .115, -.09, .11), (-8.75, .2, -.15, .19), (-8.54, .272, -.202, .252)]
    put('radome', loft([ring(0, (a + b) / 2, z, w, max(.004, (a - b) / 2), 2, 40) for z, a, b, w in curve(N, 16)]), RADOME, 60)
    # 前緣延伸板和機背平面連成一片：z, 半寬, 邊緣高, 頂, 底, 平坦程度
    D = [(-4.75, .42, .5, .56, .4, 1.6), (-4.2, .68, .51, .64, .36, 1.6), (-3.6, .91, .5, .68, .32, 1.6), (-2.75, 1.27, .47, .72, .26, 1.7), (-1.8, 1.6, .42, .74, .18, 1.8), (-.86, 1.82, .36, .74, .1, 2),
         (.33, 1.92, .29, .73, .04, 2.2), (1.6, 1.86, .26, .7, .02, 2.6), (3.2, 1.55, .27, .66, .02, 3.4), (4.5, 1.24, .29, .62, .0, 4), (5.6, 1.08, .27, .56, -.05, 4), (6.5, .98, .2, .48, -.1, 3.4), (7.15, .9, .08, .36, -.1, 2.6)]
    R = []
    for z, w, e, a, b, q in curve(D, 48):
        X_ = [sin(pi / 2 * k / 12) for k in range(-12, 13)]
        y = lambda x, h: e + (h - e) * (1 - abs(x) ** q)
        R.append([V((x * w, y(x, a) + (.012 if abs(x) == 1 else 0), z)) for x in X_] + [V((x * w, y(x, b) - .012 * (abs(x) == 1), z)) for x in reversed(X_)])
    body('deck', loft(R), SKINJ, 40)
    # 機背隆起，由座艙罩後緣順到尾部
    B = [(-1.35, 1.27, .36), (-.95, 1.24, .37), (0, 1.14, .37), (1.42, 1.0, .33), (3.46, .82, .26), (4.6, .7, .2), (6.2, .5, .1)]
    body('spine', loft([ring(0, .45, z, w, h - .45, 2.3, 24) for z, h, w in curve(B, 24)]), SKINJ, 60)
    for s in (-1, 1):
        sx = lambda pts: [V((s * q.x, q.y, q.z)) for q in pts]
        # 引擎艙與斜切的平行四邊形進氣口：z, 四個角的 x 和 y, 圓角, 後傾
        I = [(-.56, .8, .04, 1.47, .04, 1.17, -.82, .47, -.82, .07, .72), (.1, .72, .06, 1.5, .06, 1.2, -.85, .4, -.85, .09, .5), (1, .5, .1, 1.5, .1, 1.21, -.87, .28, -.87, .13, .2), (2.5, .16, .2, 1.4, .2, 1.16, -.86, .1, -.86, .2, 0),
             (4.3, .05, .34, 1.18, .34, 1.04, -.8, .05, -.8, .3, 0), (5.8, .03, .42, 1.04, .42, 1.0, -.68, .03, -.68, .4, 0), (6.7, .02, .43, .99, .43, .99, -.58, .02, -.58, .47, 0), (7.1, .03, .41, .97, .41, .97, -.53, .03, -.53, .468, 0)]
        quad = lambda q: [(q[1], q[2]), (q[3], q[4]), (q[5], q[6]), (q[7], q[8])]
        rows = curve(I, 35)
        c0 = quad(rows[0])
        mid = sum((V((*q, 0)) for q in c0), V()) / 4
        def lip(k, dz, r=.05):  # 進氣口往內縮的截面
            return sx(rquad([tuple((V((*q, 0)) - (V((*q, 0)) - mid).normalized() * k)[:2]) for q in c0], r, -.56 + dz, .72))
        body('nacelle', loft([lip(.075, .06), lip(.05, .005), lip(.02, -.012)] + [sx(rquad(quad(q), max(.03, q[9]), q[0], q[10])) for q in rows], False), SKINJ, 40)
        put('duct', loft([lip(.075, .06), lip(.1, .5), lip(.14, 1.6, .1)], False), DUCTW, 40)
        put('duct end', loft([lip(.13, 1.55, .1), lip(.13, 1.6, .1)]), DARK, 0)
        # 進氣口與機身間的隔板
        put('splitter', loft([[V((s * (.72 + u + (y + .05) * .42), y, z)) for y, z in ((.06, -.62), (-.76, -.02), (-.76, 1.3), (.06, 1.3))] for u in (-.015, .015)]), SKINJ, 0, paint)
        # 噴嘴：花瓣狀的調節片，內側有收斂面和火焰穩定環
        n = 36
        P = [(.468, 7.08), (.474, 7.14), (.462, 7.3), (.43, 7.58), (.375, 7.92)]
        pet = lambda k: 1 - (.035 if k % 3 == 0 else 0)
        put('nozzle', loft([[V((s * .5 + cos(tau * k / n) * r * (pet(k) if i > 1 else 1), -.06 + sin(tau * k / n) * r * (pet(k) if i > 1 else 1), z)) for k in range(n)] for i, (r, z) in enumerate(P + [(.345, 7.92), (.37, 7.6), (.33, 7.3)])], False), HOT, 20)
        put('nozzle ring', tube([[s * .5 + cos(a) * .47, -.06 + sin(a) * .47, 7.12, .022] for a in (tau * k / 28 for k in range(28))], 0, 6, closed=True), STEEL, 60)
        put('burner', loft([ring(s * .5, -.06, z, .35, .35, 2, 18) for z in (7.3, 7.33)]), DARK, 0)
        put('flameholder', many(*[tube([[s * .5 + cos(a) * q, -.06 + sin(a) * q, 7.36, .014] for a in (tau * k / 18 for k in range(18))], 0, 5, closed=True) for q in (.12, .23)]), EMBER, 0)
        # 主翼：內外段交界有鋸齒，前緣延伸板接在翼根前
        W = [((s * 1.0, .30, -.1), (s * 1.0, .30, 4.42), .19), ((s * 4.54, .19, 1.61), (s * 4.54, .19, 4.15), .105), ((s * 4.56, .19, 1.42), (s * 4.56, .19, 4.15), .105), ((s * 6.17, .14, 2.37), (s * 6.17, .14, 4.03), .06)]
        skin.append(foil(W, .5, SKINJ, 'wing', 9))
        # 水平尾翼：翼尖斜切
        skin.append(foil([((s * .8, -.1, 4.68), (s * .8, -.1, 7.62), .11), ((s * 2.75, -.12, 7.13), (s * 2.75, -.12, 9.01), .06), ((s * 3.27, -.125, 7.78), (s * 3.27, -.125, 8.77), .03)], .5, SKINJ, 'stab', 6))
        # 外傾的垂直尾翼：紅底、下緣兩道白條
        f = lambda q, a, b: ((s * (1.0 + .92 * q), .3 + 2.66 * q, a), (s * (1.0 + .92 * q), .3 + 2.66 * q, b))
        fin = foil([(*f(0, 3.2, 6.32), .12), (*f(.93, 5.5, 6.68), .05), (*f(1, 5.78, 6.68), .035)], .5, [SKINJ, RADOME, PALE], 'fin', 28, lambda q: 0 if q < .3 else 2 if q < .345 else 1 if q < .4 else 2 if q < .445 else 1)
        skin.append(fin)
        # 掛架、翼尖滑軌與響尾蛇
        for x, z in ((2.65, 2.3), (3.95, 2.65)):
            put('pylon', loft([[V((s * x + u * w, y, z + v)) for u, v in ((0, -1.25 + d), (1, -.8 + d), (1, .8), (0, 1.15), (-1, .8), (-1, -.8 + d))] for y, w, d in ((.2, .07, 0), (-.12, .075, .1), (-.3, .055, .3))]), SKINJ, 30, paint)
        put('rail', box((.13, .13, 2.75), (s * 6.24, .14, 2.62), bev=.04), GREYM, 30)
        x = s * 6.43
        put('sidewinder', tube([[x, .14, 1.02, .012], [x, .14, 1.06, .045], [x, .14, 1.16, .064], [x, .14, 1.4, .064], [x, .14, 3.95, .064]], 0, 14), PALE, 40)
        put('sidewinder bands', many(*[lathe([(.066, 0), (.066, .07)], (x, .14, z), 14, (pi / 2, 0, 0)) for z in (1.42, 2.3)]), RADOME, 0)
        F = []
        for q in range(4):
            M = Matrix.Rotation(pi / 4 + q * pi / 2, 3, 'Z')
            for o in ([(.05, 1.5), (.28, 1.72), (.28, 1.78), (.05, 1.82)], [(.05, 3.4), (.31, 3.72), (.31, 3.93), (.05, 3.93)]):
                F.append(([M @ V((r, d * .008, z)) + V((x, .14, 0)) for d in (1, -1) for r, z in o], [(0, 1, 2, 3), (7, 6, 5, 4)] + [(i, 4 + i, 4 + (i + 1) % 4, (i + 1) % 4) for i in range(4)]))
        put('sidewinder fins', many(*F), GREYM, 0)
        put('nav light', ball((s * 6.24, .22, 1.5), (.05, .05, .12), 10, 6), GLOWG if s > 0 else GLOWR, 0)
    # 座艙罩：一整片玻璃，擋風玻璃框和中框壓在上面
    C = [(-5.72, .86, .2), (-5.3, 1.13, .33), (-4.75, 1.39, .42), (-4.0, 1.57, .465), (-3.32, 1.62, .475), (-2.3, 1.47, .45), (-1.1, 1.26, .37)]
    can = lambda z: next((lambda t: [a + (b - a) * t for a, b in zip(p, q)])((z - p[0]) / (q[0] - p[0])) for p, q in zip(CC, CC[1:]) if p[0] <= z <= q[0] + 1e-6)
    CC = curve(C, 40)
    put('canopy', loft([ring(0, .72, z, w, h - .72, 2.05, 32) for z, h, w in CC]), GLASS, 60)

    def hoop(z, r, lean=0):
        _, h, w = can(z)
        return tube([[cos(a) * (w + .008), .72 + sin(a) * (h - .712), z + lean * (1 - sin(a)), r] for a in (e + (pi - 2 * e) * i / 20 for e in (math.asin(.16 / (h - .72)),) for i in range(21))], 0, 6)
    put('canopy frame', many(hoop(-4.72, .034), hoop(-3.05, .026), hoop(-1.14, .03)), FRAME, 60)
    sill = [[w * math.sqrt(1 - (.16 / (h - .72)) ** 2) + .004, .88, z, .026] for z, h, w in (can(-5.5 + 4.36 * i / 24) for i in range(25))]
    put('canopy sill', both(tube(sill, 0, 6)), FRAME, 60)

    # ---------- 貼在表面上的標誌與面板線 ----------
    v, f = many(*skin)
    bvh = BVHTree.FromPolygons([V(q) for q in v], f)

    def hit(p, d, lift, far=3):
        q, n, _, _ = bvh.ray_cast(V(p) - V(d) * far, V(d), far * 2)
        return (None, None) if q is None else (q - V(d) * lift, -n if n.dot(V(d)) > 0 else n)

    def decal(name, part, m, o, u, w, d, lift=.014, far=3):  # part 的頂點是 (u, v)，沿 d 投影
        vv, ff = part
        P = [hit(V(o) + V(u) * q[0] + V(w) * q[1], d, lift, far)[0] for q in vv]
        F = [g for g in ff if all(P[i] is not None for i in g)]
        flip = V(u).cross(V(w)).dot(V(d)) > 0
        P = [q or V() for q in P]
        add(name, P, [tuple(reversed(g)) if flip else tuple(g) for g in F], m, 0)

    def line(pts, d, w=.02, far=3):  # 沿折線畫一條細縫
        vv, ff = [], []
        for a, b in zip(pts, pts[1:]):
            a, b = V(a), V(b)
            n, last = max(1, math.ceil((b - a).length / .16)), None
            for i in range(n + 1):
                q, nn = hit(a.lerp(b, i / n), d, .01, far)
                if q is None or last is not None and abs((q - last).dot(V(d))) > .12:
                    last = q
                    if q is None:
                        continue
                    new = True
                else:
                    new = last is None
                e = (b - a).cross(V(d)).normalized() * w / 2
                vv += [q + e, q - e]
                k = len(vv)
                if not new:
                    ff.append((k - 4, k - 2, k - 1, k - 3))
                last = q
        if ff:
            nrm = (V(vv[ff[0][1]]) - V(vv[ff[0][0]])).cross(V(vv[ff[0][3]]) - V(vv[ff[0][0]]))
            add('panel line', vv, [tuple(reversed(g)) for g in ff] if nrm.dot(V(d)) > 0 else ff, SEAM, 0)

    def text(s_, h):
        cu = bpy.data.curves.new(s_, 'FONT')
        cu.body, cu.size, cu.align_x, cu.align_y, cu.offset, cu.resolution_u = s_, h, 'CENTER', 'CENTER', h * .018, 3
        ob = bpy.data.objects.new(s_, cu)
        SC.collection.objects.link(ob)
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        r = [(q.co.x, q.co.y) for q in me.vertices], [tuple(g.vertices) for g in me.polygons]
        bpy.data.objects.remove(ob)
        return r

    def rect(x0, y0, x1, y1, n=6):
        return [(x0 + (x1 - x0) * i / n, y) for y in (y0, y1) for i in range(n + 1)], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]

    def disc(r, n=28):
        return [(0, 0)] + [(cos(tau * i / n) * r * k, sin(tau * i / n) * r * k) for k in (.5, 1) for i in range(n)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]

    def star(r):
        P = [(sin(tau * i / 10) * r * (1 if i % 2 == 0 else .382), cos(tau * i / 10) * r * (1 if i % 2 == 0 else .382)) for i in range(10)]
        return [(0, 0)] + P, [(0, 1 + (i + 1) % 10, 1 + i) for i in range(10)]

    def insignia(r, o, u, w, d):
        decal('insignia bar', rect(-r * 2, -r * .3, r * 2, r * .3, 10), NAVYB, o, u, w, d, .012)
        for a, b in ((-1.92, -1), (1, 1.92)):
            decal('insignia bar', rect(a * r, -r * .2, b * r, r * .2), PALE, o, u, w, d, .018)
        decal('insignia', disc(r), NAVYB, o, u, w, d, .02)
        decal('insignia star', star(r * .97), PALE, o, u, w, d, .028)

    def flake(r):
        P = []
        for k in range(6):
            a = tau * k / 6 + pi / 6
            for (x0, y0), (x1, y1), w in (((0, 0), (r, 0), .055), ((r * .55, 0), (r * .8, r * .25), .045), ((r * .55, 0), (r * .8, -r * .25), .045), ((r * .28, 0), (r * .45, r * .17), .04), ((r * .28, 0), (r * .45, -r * .17), .04)):
                l = math.hypot(x1 - x0, y1 - y0)
                nx, ny = -(y1 - y0) / l * w * r, (x1 - x0) / l * w * r
                Q = [(x0 + nx, y0 + ny), (x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny)]
                P.append(([(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), 0) for x, y in Q], [(0, 1, 2, 3)]))
        return many(*P)

    dn, up_ = (0, -1, 0), (0, 1, 0)
    for s in (-1, 1):
        o, fwd, ins = (-s, 0, 0), (0, 0, -s), (s * .92, 2.66, 0)
        X3 = lambda pts, y=0: [(s * x, y, z) for x, z in pts]
        Z3 = lambda pts: [(s * 1.2, y, z) for z, y in pts]
        insignia(.3, (s * 3.75, 0, 2.35), (1, 0, 0), (0, 0, -1), dn)
        insignia(.2, (s, .02, -3.3), fwd, up_, o)
        decal('navy', text('NAVY', .36), NAVYB, (s * 1.5, -.3, 4.3), fwd, up_, o)
        decal('number', text('24', .36), NAVYB, (s, .28, -6.55), fwd, up_, o)
        # 尾翼雪花：兩面都貼
        fo = V((s * (1 + .92 * .7), .3 + 2.66 * .7, 5.85))
        fu, fn = V((s * .92, 2.66, 0)).normalized(), V((2.66 * s, -.92, 0)).normalized()
        for q in (1, -1):
            decal('snowflake', flake(.46), PALE, fo, (0, 0, 1), fu, fn * -q, .012, .5)
        # 機翼：前緣襟翼、襟翼與副翼、摺疊線
        for d in (dn, up_):
            line(X3([(1.95, 1.28), (4.5, 2.14)]), d); line(X3([(4.6, 2.1), (6.1, 2.68)]), d)
            line(X3([(1.3, 3.42), (6.1, 3.5)]), d, .026)
            line(X3([(4.27, 3.48), (4.27, 4.12)]), d); line(X3([(4.55, 1.5), (4.55, 3.45)]), d, .026)
            line(X3([(2.05, 1.35), (2.05, 3.42)]), d, .014); line(X3([(3.2, 1.75), (3.2, 3.42)]), d, .014); line(X3([(5.4, 2.45), (5.4, 3.47)]), d, .014)
            line(X3([(1.1, 5.9), (2.9, 7.75)]), d, .014)
        # 機背、機身
        line(X3([(.72, -3.9), (.72, 2.9)]), dn, .016)
        for z, a, b in ((-1.6, .7, 1.6), (-.2, .7, 1.85), (1.1, .4, 1.8), (2.9, .3, 1.5), (4.6, .1, 1.0), (5.7, .1, .9)):
            line(X3([(a, z), (b, z)]), dn, .016)
        line(Z3([(-7.45, .45), (-7.45, -.25)]), o, .02)
        for z, a, b in ((-6.0, .6, -.3), (-5.2, .7, -.3), (-4.1, .35, -.3), (-2.5, .2, -.3), (1.6, -.02, -.78), (3.1, 0, -.75), (4.7, .1, -.7), (6.1, .2, -.5)):
            line(Z3([(z, a), (z, b)]), o, .016)
        line(Z3([(-7.4, .02), (-1.2, -.12)]), o, .014); line(Z3([(1.0, -.5), (6.6, -.42)]), o, .014)
        # 方向舵鉸鏈
        g = lambda q, z: V((s * (1 + .92 * q), .3 + 2.66 * q, z))
        for q in (1, -1):
            line([g(.2, 5.6), g(.74, 6.07)], fn * -q, .024, .5); line([g(.74, 6.07), g(.74, 6.55)], fn * -q, .02, .5); line([g(.2, 5.6), g(.2, 6.36)], fn * -q, .02, .5)
        # 編隊燈條
        decal('formation light', rect(-.3, -.03, .3, .03), GLOWF, (s, .42, -7.0), fwd, up_, o, .016)
        decal('formation light', rect(-.35, -.03, .35, .03), GLOWF, (s * 1.5, .06, 3.9), fwd, up_, o, .016)
    gx = [(u * (.17 + .17 * (z / 2.2) ** .7), -z) for z in (2.2 * i / 12 for i in range(13)) for u in (-1, -.75, -.5, -.25, 0, .25, .5, .75, 1)]
    decal('anti glare', (gx, [(i * 9 + j, i * 9 + 9 + j, i * 9 + 10 + j, i * 9 + 1 + j) for i in range(12) for j in range(8)]), GLARE, (0, 0, -7.5), (1, 0, 0), (0, 0, -1), dn, .012)
    decal('gun port', ([(q[0] * .055, q[1] * .2) for q in disc(1)[0]], disc(1)[1]), DARK, (0, 0, -8.05), (1, 0, 0), (0, 0, -1), dn, .012)
    # 散熱格柵、天線、機砲口、尾鉤
    for x in (.42, .62):
        decal('vent', many(*[([(q[0], q[1], 0) for q in r[0]], r[1]) for r in (rect(x - .08, -.28, x + .08, .28), rect(-x - .08, -.28, -x + .08, .28))]), DARK, (0, 0, 4.95), (1, 0, 0), (0, 0, -1), dn, .016)
    put('antenna', loft([[V((u * w, y, z)) for u, z in ((0, a), (1, (a + b) / 2), (0, b), (-1, (a + b) / 2))] for y, w, a, b in ((.95, .03, 1.75, 2.2), (1.28, .015, 2.0, 2.25))]), SKINJ, 0, paint)
    put('belly antenna', loft([[V((u * w, y, z)) for u, z in ((0, a), (1, (a + b) / 2), (0, b), (-1, (a + b) / 2))] for y, w, a, b in ((-.3, .03, -6.55, -6.1), (-.66, .015, -6.25, -6.05))]), SKINJ, 0, paint)
    put('pitot', both(tube([[.3, -.02, -7.7, .02], [.44, -.05, -7.75, .018], [.45, -.05, -8.1, .012]], 0, 6)), GREYM, 0)
    put('hook', tube([[0, -.5, 5.2, .035], [0, -.56, 7.1, .03], [0, -.68, 7.35, .05]], 0, 6), PALE, 0)
    put('hook tip', box((.12, .1, .16), (0, -.68, 7.38), bev=.02), DARK, 0)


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
