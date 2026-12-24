"""用 Blender 建出開場和結尾動畫的人物、場景與道具，存成 assets/models/film.blend。

blender -b --factory-startup -P tools/make_film.py
接著 blender -b assets/models/film.blend -P tools/export_models.py 轉成 film.json。

會覆蓋 film.blend：手動改過就只跑匯出。
人物面向 +z（Blender 的 -Y）。頭部模型以頭的半徑為 1、頭中心為原點，由 src/actors.js 縮放、裝上眼睛和嘴。
嘴型、張嘴時的鬍子、帽尖搖晃是形狀鍵（shape key），匯出後就是 three.js 的 morph target。
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from modelkit import *
from mathutils.bvhtree import BVHTree

random.seed(7)
FACE = shaded('face skin', .6)
HAIR = shaded('hair', .62)
KNIT = shaded('cloth', .95)
TINT = mat('tint cloth', '#ffffff', .92, tint=1)
TINTG = mat('tint gloss', '#ffffff', .3, tint=1)
TINTS = mat('tint skin', '#ffffff', .62, tint=1)
SCLERA = mat('sclera', '#fbfaf6', .12)
IRIS = mat('iris', '#ffffff', .1, tint=1)
LIP = mat('lip line', '#7c3430', .6)
MOUTHM = mat('mouth inside', '#4a1218', .5)
TEETH = mat('teeth', '#fdfaf0', .25)
TONGUE = mat('tongue', '#dd6670', .45)
RUBBER = mat('dark rubber', '#1b1e26', .55)
AMBER = mat('amber lens', '#e0862a', .08, .6)
SHADE = mat('shades lens', '#3a4252', .05, 1)
FRAME = mat('glasses frame', '#1c1d24', .3)
DENIM = mat('denim', '#4467a6', .9)
SHOE = mat('shoe', '#7a3b2c', .6)
SOLE = mat('sole', '#efe6d6', .8)
OAK = shaded('planks', .5)
WALLP = shaded('wall', .95)
TRIM = mat('trim', '#e0d3b8', .6)
BRICK = shaded('brick', .92)
SOOTM = mat('soot', '#17110f', .95)
FLAME = mat('flame', '#ff9a30', .5, 0, 1)
FLAMEC = mat('flame core', '#ffe08a', .5, 0, 1)
RUG = shaded('rug', 1)
BOOK = shaded('books', .75)
NEEDLE = shaded('needles', .9)
NAVY = shaded('ship paint', .7)
WINLIT = mat('window lit', '#ffd89a', .4, 0, 1)
PENCIL = mat('pencil red', '#d8262f', .4)
LEADW = mat('pencil wood', '#f0d6a8', .8)
WAX = mat('mug white', '#f8f6f0', .25)
COCOA = mat('cocoa', '#4a2a1a', .3)

sk, blush = lin('#eba781'), lin('#e5786a')


def P2(p):
    return V((p.co.x, p.co.z, -p.co.y))


def bvh(*obs):  # 遊戲座標的射線查詢
    v, f = [], []
    for o in obs:
        k = len(v)
        v += [P2(p) for p in o.data.vertices]
        f += [[i + k for i in q.vertices] for q in o.data.polygons]
    return BVHTree.FromPolygons(v, f)


def keyed(ob, shapes):
    """shapes：{名稱: 函式(遊戲座標) -> 新座標}"""
    base = [P2(p) for p in ob.data.vertices]
    ob.shape_key_add(name='Basis')
    for n, fn in shapes.items():
        k = ob.shape_key_add(name=n)
        for i, p in enumerate(base):
            q = fn(p)
            k.data[i].co = (q[0], -q[2], q[1])
    return ob


def surf(x, y, a=1, b=1.02, c=.96):
    return c * math.sqrt(max(.0, 1 - (x / a) ** 2 - (y / b) ** 2))


def bump(p, c, r):
    return math.exp(-((p - V(c)).length / r) ** 2)


def streak(c0, c1, f=26, ax=(1, 0, 0)):  # 髮絲色差
    a, b, d = lin(c0), lin(c1), V(ax)
    return lambda p, n: mixc(a, b, .5 + .5 * sin(p.dot(d) * f + noise.noise(p * 3) * 5) * .8 + noise.noise(p * 11) * .25)


# ======================================================================
#  共用：眼睛、眼皮、手
# ======================================================================
def eyes():
    model('eye')      # 半徑 1，看向 +z；虹膜用 dyed 上色
    prof = [0, .16, .3, .34, .5, .58, .64, .8, 1.1, 1.5, 2.0, 2.6]
    n = 24
    v = [(0, 0, 1)] + [(sin(a) * cos(tau * j / n), sin(a) * sin(tau * j / n), cos(a) * (1 if a > .6 else .985)) for a in prof[1:] for j in range(n)] + [(0, 0, -1)]
    f, m = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)], [0] * n
    for i in range(len(prof) - 2):
        o = 1 + i * n
        f += [(o + j, o + n + j, o + n + (j + 1) % n, o + (j + 1) % n) for j in range(n)]
        m += [0 if prof[i + 2] < .35 else 1 if prof[i + 2] < .59 else 0 if prof[i + 2] < .65 else 2] * n
    o = 1 + (len(prof) - 2) * n
    f += [(o + j, len(v) - 1, o + (j + 1) % n) for j in range(n)]
    m += [2] * n
    add('eyeball', v, f, [EYE, IRIS, SCLERA], 180, fm=m)
    model('glint')
    v, f = many(ball((.2, .26, .97), (.12, .14, .05), 8, 6), ball((-.17, -.2, 1.0), (.055, .055, .03), 6, 5))
    add('glint', v, f, FUR, 180)
    for name, s in (('lid_up', 1), ('lid_low', -1)):
        model(name)   # 半球殼，邊緣水平；繞 x 軸轉就會闔上
        out, fo = grid(lambda u, w: V((cos(pi * u) * cos(w * pi / 2), s * sin(w * pi / 2), sin(pi * u) * cos(w * pi / 2))) * 1.09, 16, 6, s > 0)
        v, f = many((out, fo))
        add('lid', v, f, TINTS, 180)
        if s > 0:
            v, f = tube([[cos(a) * 1.1, 0, sin(a) * 1.1, .055 * sin(a) ** .5 + .004] for a in (pi * (.06 + .88 * i / 18) for i in range(19))], 0, 6)
            add('lash line', v, f, EYE, 180)


def hand(name, curl, spread=.12, thumb=(.72, .62, -.25), tcurl=.35, glove=0):
    """手腕在原點、手指朝 +y、拇指在 +x、掌心朝 -z，全長約 1"""
    model(name)
    g = 1.16 if glove else 1
    P = [ball((.0, .3, 0), (.245 * g, .29, .115 * g), 16, 10), tube([[0, -.12, 0, .15 * g], [0, .04, 0, .155 * g], [0, .2, 0, .17 * g]], 5, 12, flat=(1, .72), up=(1, 0, 0)), ball((.13, .2, -.05), (.12, .19, .1), 12, 8)]
    for i, (x, L, r) in enumerate(((.17, .4, .071), (.058, .45, .074), (-.057, .42, .072), (-.166, .33, .064))):
        c = curl[i] if hasattr(curl, '__len__') else curl
        p, a, pts = V((x, .5, 0)), 0, [[x * .92, .34, 0, r * g], [x, .5, 0, r * g]]
        s = x / .17 * spread
        for k, q in enumerate((.42, .33, .25)):
            a += c * (.8 if k == 0 else 1)
            p = p + V((sin(s) * cos(a), cos(a) * cos(s), -sin(a))) * L * q * 1.08
            pts.append([*p, r * g * (.97, .92, .8)[k]])
        e = V(pts[-1][:3])
        P += [tube(pts, 10, 10), ball(e, r * g * .84, 10, 8)]
    t, d = V((.15, .16, -.03)), V(thumb).normalized()
    pts = [[*t, .088 * g]]
    for k, q in enumerate((.17, .15, .11)):
        d = (d + V((-.35, .25, -.35)) * tcurl * (k > 0)).normalized()
        t = t + d * q
        pts.append([*t, (.085, .078, .066)[k] * g])
    P += [tube(pts, 8, 10), ball(pts[-1][:3], .068 * g, 10, 8)]
    fused(name, P, TINTG if glove else TINTS, .027, 1100, 4)


def hands():
    hand('hand', (.32, .36, .42, .5), .1)
    hand('hand_flat', (.03, .02, .03, .06), .2, (.8, .55, -.1), .05)
    hand('hand_grip', (1.05, 1.1, 1.15, 1.2), .02, (.45, .7, -.6), .9)
    hand('glove', (.38, .42, .48, .55), .08, glove=1)
    hand('glove_flat', (.03, .02, .03, .05), .05, (.6, .75, -.1), .05, glove=1)
    hand('glove_grip', (1.05, 1.1, 1.15, 1.2), .02, (.45, .7, -.6), .9, glove=1)


# ======================================================================
#  嘴：貼在臉上的三層（輪廓、牙齒與舌頭），用形狀鍵變化
# ======================================================================
SAY = {  # 半寬、嘴角高、上緣、下緣
    'flat': (.2, 0, .008, -.008), 'open': (.23, .0, .1, -.17), 'small': (.11, .0, .07, -.08), 'sad': (.2, -.075, .03, .014),
    'smile': (.31, .1, -.035, -.052), 'grin': (.33, .1, .015, -.2)}


def mouth(name, y0, obs, wide=1.):
    model(name)
    t = bvh(*obs)

    def at(x, y, off):
        h = t.ray_cast(V((x, y, 4)), V((0, 0, -1)))[0]
        return V((x, y, (h.z if h else .8) + off))

    def shape(k, u, v, pad):
        w, c, a, b = SAY[k]
        w, e = w * wide + pad, 1 - u * u
        top, bot = c + (a - c) * e + pad * (.35 + .65 * e), c + (b - c) * e - pad * (.35 + .65 * e)
        return u * w, y0 + bot + (top - bot) * v
    layers = [('lips', LIP, 18, 6, .034, .012, lambda k, u, v: shape(k, u, v, .034)), ('inside', MOUTHM, 18, 6, 0, .02, lambda k, u, v: shape(k, u, v, .004))]

    def teeth(k, u, v):
        w, c, a, b = SAY[k]
        h = max(0, (a - b) - .06)
        x, y = shape(k, u * .78, 1, 0)
        return x, y - .008 - min(h * .34, .06) * (1 - v)

    def tongue(k, u, v):
        w, c, a, b = SAY[k]
        h = max(0, (a - b) - .07)
        x, y = shape(k, u * .6, 0, 0)
        return x, y + .01 + h * .42 * v * (1.03 - u * u) ** .5
    layers += [('teeth', TEETH, 12, 2, 0, .042, teeth), ('tongue', TONGUE, 12, 3, 0, .038, tongue)]
    for n, m, nu, nv, _, off, fn in layers:
        uv = [(i / nu * 2 - 1, j / nv) for i in range(nu + 1) for j in range(nv + 1)]
        mk = lambda k: [at(*fn(k, u, v), off) for u, v in uv]
        w = nv + 1
        f = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1) for i in range(nu) for j in range(nv)]
        ob = add(n, mk('open'), f, m, 180)
        assert len(ob.data.vertices) == len(uv), (name, n)
        for k in SAY:
            q = mk(k)
            ks = ob.shape_key_add(name='Basis' if k == 'flat' else k)
            for i, p in enumerate(q):
                ks.data[i].co = (p.x, -p.z, p.y)
        ob.data.vertices.foreach_set('co', [c for d in ob.data.shape_keys.reference_key.data for c in d.co])  # flat 是基準，網格本身也要一致


# ======================================================================
#  米亞
# ======================================================================
def skincol(noseY=-.1, noseZ=1.05, k=.62):
    def fn(p, n):
        b = max(bump(V((abs(p.x), p.y, p.z)), (.52, -.24, .76), .24) * k, bump(p, (0, noseY, noseZ), .17) * .7, bump(V((abs(p.x), p.y, p.z)), (1.08, -.05, 0), .16) * .5)
        return mixc(sk, blush, b)
    return fn


def mia():
    model('mia_head')
    P = [ball((0, 0, 0), (1, 1.02, .96), 28, 18), ball((0, -.62, .4), (.42, .3, .38)), ball((0, -.1, .97), (.125, .105, .13), 12, 8), tube([[0, -.7, -.05, .4], [0, -1.35, -.08, .36]], 4, 14)]
    for x in (-1, 1):
        P += [ball((x * .43, -.36, .42), (.46, .42, .46)), ball((x * .99, -.06, -.02), (.12, .21, .16))]
    skull = fused('skin', P, FACE, .05, 2600, 5, skincol())
    hc = streak('#4a2817', '#7a4629', 24)
    H = [ball((0, .17, -.13), (1.09, 1.0, 1.0), 26, 16)]
    for i in range(8):  # 瀏海
        x = -.86 + i * 1.72 / 7
        y = .76 - .5 * abs(x) ** 2.6
        H.append(tube([[x * .12, 1.13, .12, .2], [x * .62, 1.03, .62, .24], [x * .95, .86, surf(x * .9, .8) + .1, .2], [x * 1.05 + .06, y, surf(min(.93, abs(x) * 1.0), y * .9) + .07, .04]], 9, 10))
    for x in (-1, 1):
        H += [tube([[x * .8, .7, .45, .2], [x * 1.0, .3, .32, .16], [x * 1.02, -.12, .22, .1], [x * .96, -.4, .2, .02]], 9, 9)]
        H += [ball((x * 1.12, .62, -.2), (.4, .42, .4), 16, 12)]
        H += [tube([[x * 1.12 + .3 * cos(a) * x, .62 + .36 * sin(a), -.2 + .24 * sin(a * 2 + 1), .11] for a in (k * .8 for k in range(8))], 20, 7)]
    fused('hair', H, HAIR, .042, 4200, 3, hc)
    v, f = both(many(furring((.86, .5, -.18), .2, .075, 16, 7, (0, 0, -1.15), .12), ball((.93, .74, .06), (.07, .07, .07), 8, 6), *[tube([[.93, .74, .06, .03], [.93 + s * .13, .86, .1, .1], [.93 + s * .26, .78, .12, .1], [.93 + s * .13, .69, .1, .07], [.93, .74, .06, .03]], 10, 7, flat=(.4, 1), up=(0, 0, 1)) for s in (-1, 1)]))
    add('hair ties', v, f, REDG, 60)
    mouth('mia_mouth', -.43, [skull])
    model('mia_body')  # 腳底在 0
    knit = lambda c0, c1, f=150: (lambda a, b: lambda p, n: mixc(a, b, .5 + .5 * sin(p.y * f) * (.6 + .4 * sin(math.atan2(p.x, p.z) * 24))))(lin(c0), lin(c1))
    T = curve([(.245, .16, .135), (.26, .175, .15), (.33, .172, .15), (.42, .158, .135), (.5, .13, .11), (.55, .085, .08), (.585, .07, .07)], 20)
    v, f = loft([[V((sin(a) * rx, y, cos(a) * rz + .005)) for a in (tau * k / 28 for k in range(28))] for y, rx, rz in T])
    add('sweater', v, f, KNIT, 180, knit('#e2a21f', '#f7bf3d'))
    v, f = many(furring((0, .255, .005), .155, .024, 40, 7, sq=(1, .86), lump=.05, freq=22), furring((0, .575, .0), .075, .026, 26, 7, sq=(1, .95), lump=.05, freq=16))
    add('rib', v, f, KNIT, 180, knit('#d08f14', '#eab02f', 10))
    # 胸前的雪花
    snow = []
    front = lambda x, y: V((x, y, .005 + math.sqrt(max(0, 1 - (x / .168) ** 2)) * .146 + .004))
    for k in range(6):
        a = tau * k / 6
        snow.append(tube([list(front(sin(a) * r, .38 + cos(a) * r)) for r in (0, .025, .055)], 0, 5, .006))
        for s in (-1, 1):
            snow.append(tube([list(front(sin(a) * .036, .38 + cos(a) * .036)), list(front(sin(a) * .036 + sin(a + s * .9) * .02, .38 + cos(a) * .036 + cos(a + s * .9) * .02))], 0, 5, .005))
    v, f = many(*snow)
    add('snowflake', v, f, FUR, 60)
    L = tube([[.075, .3, 0, .082], [.085, .2, .0, .078], [.09, .1, .0, .07], [.09, .085, 0, .074]], 8, 14)
    v, f = both(many(L, furring((.09, .092, 0), .062, .017, 20, 6, lump=.03)))
    v2, f2 = lathe([(.13, .2), (.15, .24), (.15, .28)], (0, 0, 0), 18)
    v, f = many((v, f), (v2, f2))
    add('jeans', v, f, DENIM, 180)
    v, f = both(many(ball((.093, .052, .035), (.068, .052, .115), 16, 10), furring((.09, .085, -.005), .05, .02, 16, 6)))
    add('slippers', v, f, COAT, 180)
    v, f = both(ball((.093, .09, .13), .026, 8, 6, lump=.2))
    add('slipper pompoms', v, f, FUR, 180)


# ======================================================================
#  爸爸
# ======================================================================
def dad():
    model('dad_head')
    P = [ball((0, .06, 0), (.96, 1.02, .95), 28, 18), ball((0, -.42, .14), (.76, .7, .74)), ball((0, .3, .72), (.58, .12, .2)), tube([[0, .2, .88, .07], [0, .02, 1.02, .115], [0, -.1, 1.1, .165]], 7, 12), tube([[0, -.7, -.1, .44], [0, -1.4, -.12, .42]], 4, 14)]
    for x in (-1, 1):
        P += [ball((x * .1, -.14, 1.02), (.09, .07, .09), 10, 7), ball((x * .97, -.02, -.02), (.12, .23, .17)), ball((x * .5, -.16, .55), (.32, .24, .32))]
    skin = fused('skin', P, FACE, .048, 2600, 4, skincol(-.1, 1.16, .4))
    hc = streak('#5d3018', '#96572f', 22, (.8, .6, 0))
    H = [ball((0, .27, -.17), (1.05, .97, .98), 26, 16)]
    for i in range(7):  # 往旁邊梳的瀏海
        t = i / 6
        H.append(tube([[-.62 + t * 1.1, .92 + .12 * sin(t * 3), .42 - .1 * t, .2], [-.5 + t * 1.15, 1.13 + .1 * sin(t * 3), .72 - .16 * t, .23], [-.12 + t * 1.05, 1.17 - .06 * t, .8 - .3 * t, .19], [.3 + t * .8, 1.0 - .22 * t, .74 - .42 * t, .05]], 10, 10))
    for x in (-1, 1):
        H.append(tube([[x * .92, .5, .2, .16], [x * .97, .1, .2, .11], [x * .93, -.25, .22, .12]], 7, 9))
    fused('hair', H, HAIR, .045, 3000, 3, hc)
    B = [ball((0, -.56, .16), (.85, .56, .76), 24, 14), ball((0, -.86, .42), (.5, .3, .42))]
    for i in range(13):
        a = (i - 6) / 6 * 1.35
        x, z = sin(a), cos(a)
        B.append(tube([[x * .86, -.38 - .1 * z, .12 + z * .72, .14], [x * .82, -.72, .16 + z * .7, .16], [x * .62, -1.06 - .1 * z, .16 + z * .56, .12], [x * .46 + .05 * sin(i * 2.1), -1.24 - .16 * z, .14 + z * .5, .02]], 9, 9))
    beard = fused('beard', B, HAIR, .042, 3000, 2, streak('#5a2d16', '#8d4e29', 26))
    v, f = both(tube([[0, -.27, 1.06, .1], [.18, -.3, 1.04, .13], [.4, -.38, .92, .09], [.56, -.36, .8, .015]], 12, 9))
    v = [p * (1 + .015 * noise.noise(p * 12)) for p in v]
    add('moustache', v, f, HAIR, 180, streak('#5a2d16', '#8d4e29', 30))
    G = []
    for x in (-1, 1):
        G += [tube([[x * .38 + sin(a) * .315, .13 + cos(a) * .3, 1.05 - .03 * abs(sin(a))] for a in (tau * k / 30 for k in range(30))], 0, 7, .034, closed=True), tube([[x * .69, .2, 1.0], [x * .92, .2, .72], [x * 1.02, .16, .1], [x * 1.0, .02, -.12]], 9, 6, .028)]
    G.append(tube([[-.1, .2, 1.07], [0, .25, 1.1], [.1, .2, 1.07]], 6, 6, .03))
    v, f = many(*G)
    add('glasses', v, f, FRAME, 180)
    mouth('dad_mouth', -.5, [skin, beard])
    model('dad_body')
    K = lambda a, b, f: (lambda c, d: lambda p, n: mixc(c, d, .5 + .5 * sin(math.atan2(p.x, p.z) * f)))(lin(a), lin(b))
    T = curve([(.72, .225, .165), (.8, .245, .185), (.95, .25, .2), (1.1, .245, .18), (1.24, .225, .15), (1.32, .16, .125), (1.37, .115, .11)], 24)
    v, f = loft([[V((sin(a) * rx, y, cos(a) * rz)) for a in (tau * k / 32 for k in range(32))] for y, rx, rz in T])
    add('sweater', v, f, KNIT, 180, K('#23262f', '#343946', 40))
    v, f = many(furring((0, 1.375, .0), .105, .036, 34, 8, lump=.03, freq=20), furring((0, 1.425, .0), .098, .036, 34, 8, lump=.03, freq=20))
    add('turtleneck', v, f, KNIT, 180, K('#1f222a', '#3a3f4c', 34))
    # 開襟毛衣
    def card_(off):
        def fn(u, w):
            a = .42 + u * (tau - .84)
            y = .6 + w * .74
            i = max(0, min(1, (y - .72) / .6))
            q = T[min(24, int(i * 22))]
            fl = .02 + .035 * smo(.8, .6, y)
            return V((sin(a) * (q[1] + off + fl), y, cos(a) * (q[2] + off + fl)))
        return fn
    a, fa = grid(card_(.022), 40, 14)
    b, fb = grid(card_(.004), 40, 14, True)
    v, f = many((a, fa), (b, fb))
    add('cardigan', v, f, KNIT, 180, lambda p, n: mixc(lin('#5a6b3e'), lin('#74874f'), .5 + .5 * sin(p.y * 120)))
    fn = card_(.022)
    v, f = many(*[tube([list(fn(u, w)) for w in (i / 14 for i in range(15))], 0, 7, .024) for u in (0, 1)], tube([list(fn(u / 40, 0)) for u in range(41)], 0, 7, .024))
    add('cardigan rib', v, f, KNIT, 180, lambda p, n: lin('#46552f'))
    v, f = many(*[ball(fn(0, w) + V((.0, 0, .024)), (.016, .016, .009), 8, 5) for w in (.12, .34, .56, .78)])
    add('buttons', v, f, WOODL, 60)
    c = fn(.02, .84)
    v, f = lathe([(.001, 0), (.038, 0), (.036, .008), (.001, .01)], c + V((.05, 0, .012)), 18, (pi / 2, 0, 0))
    add('pin', v, f, REDG, 40)
    v, f = tube([[c.x + .032, c.y - .018, c.z + .024], [c.x + .068, c.y + .018, c.z + .024]], 1, 5, .005)
    add('pin bar', v, f, WHITE, 60)
    L = tube([[.1, .86, 0, .115], [.115, .6, .005, .1], [.12, .42, .01, .085], [.12, .2, 0, .078], [.12, .09, 0, .085]], 12, 16)
    v, f = both(many(L, furring((.12, .095, 0), .068, .017, 22, 6, lump=.04)))
    v2, f2 = lathe([(.19, .72), (.21, .8), (.2, .86)], (0, 0, 0), 20)
    v2 = [V((p.x, p.y, p.z * .78)) for p in v2]
    v, f = many((v, f), (v2, f2))
    add('trousers', v, f, KNIT, 180, lambda p, n: [x * (1 + .1 * sin(p.x * 160)) for x in lin('#77624a')])
    v, f = both(ball((.125, .055, .06), (.075, .055, .15), 16, 10))
    add('shoes', v, f, SHOE, 180)
    v, f = both(ball((.125, .018, .06), (.08, .022, .157), 16, 6))
    add('soles', v, f, SOLE, 180)


# ======================================================================
#  甲板精靈
# ======================================================================
def elf():
    model('elf_head')
    P = [ball((0, 0, 0), (1, 1.0, .95), 28, 18), ball((0, -.5, .3), (.52, .42, .48)), tube([[0, .06, .92, .06], [0, -.03, 1.08, .1], [0, .02, 1.22, .085]], 6, 10), tube([[0, -.7, -.05, .38], [0, -1.3, -.08, .34]], 4, 14)]
    for x in (-1, 1):
        P += [ball((x * .45, -.3, .5), (.36, .32, .36)), tube([[x * .85, -.02, -.02, .19], [x * 1.25, .1, -.1, .19], [x * 1.6, .26, -.2, .12], [x * 1.92, .46, -.3, .015]], 10, 12, flat=(1.15, .45), up=(0, 1, 0))]
    skin = fused('skin', P, FACE, .048, 2700, 4, lambda p, n: mixc(skincol(.0, 1.2, .75)(p, n), blush, smo(1.3, 1.9, abs(p.x)) * .6))
    H = [tube([[x * .3, .75, .72, .14], [x * .75, .62, surf(x * .7, .6) + .06, .15], [x * 1.0, .42, surf(min(.95, abs(x)), .4) + .05, .03]], 7, 8) for x in (-.85, -.55, -.2, .2, .55, .85)]
    fused('hair', H, HAIR, .04, 700, 2, streak('#8a3f16', '#c8692a', 20))
    # 飛行甲板頭盔、耳罩、護目鏡、麥克風
    v, f = grid(lambda u, w: V((sin(tau * u) * sin(w * 1.75) * 1.13, .2 + cos(w * 1.75) * 1.0, -.1 + cos(tau * u) * sin(w * 1.75) * 1.14)) + V((0, .4 * smo(.62, 1, w) * max(0, cos(tau * u)), 0)), 30, 9)
    add('helmet', v, f, TINTG, 60)
    v, f = tube([[sin(tau * u) * 1.118, .2 + cos(1.75) * 1.0 + .4 * max(0, cos(tau * u)), -.1 + cos(tau * u) * 1.122] for u in (i / 30 for i in range(30))], 0, 6, .045, closed=True)
    add('helmet edge', v, f, RUBBER, 180)
    v, f = both(many(lathe([(.36, 0), (.4, .04), (.4, .16), (.32, .27), (.2, .3)], (.9, -.02, .0), 18, (0, 0, -pi / 2)), furring((.95, -.02, 0), .3, .08, 20, 7, (0, 0, pi / 2), .04), box((.1, .5, .16), (1.13, .42, -.02), (0, 0, .15), .03)))
    add('ear cups', v, f, RUBBER, 50)
    v, f = many(tube([[-1.16, -.12, .1], [-1.05, -.45, .55], [-.6, -.62, .95], [-.3, -.55, 1.08]], 10, 6, .025), ball((-.26, -.54, 1.09), (.09, .07, .06), 10, 7))
    add('microphone', v, f, RUBBER, 180)
    def visor(off, sx, sy):
        return lambda u, w: V((sin((u - .5) * 1.75) * (1.12 + off) * sx, .78 + (w - .5) * .44 * sy * (1 - .25 * abs(2 * u - 1) ** 4), -.08 + cos((u - .5) * 1.75) * (1.13 + off) - (w - .5) * .3 * sy))
    a, b = grid(visor(.06, 1.04, 1.25), 18, 6), grid(visor(-.05, 1.04, 1.25), 18, 6, True)
    v, f = many(a, b, *[tube([list(visor(.05, 1.04, 1.25)(u, w)) for u, w in e], 0, 6, .05) for e in ([(i / 18, 0) for i in range(19)], [(i / 18, 1) for i in range(19)], [(0, i / 4) for i in range(5)], [(1, i / 4) for i in range(5)])])
    add('goggle frame', v, f, RUBBER, 180)
    v, f = grid(visor(.1, 1.0, .95), 18, 5)
    add('goggle lens', v, f, AMBER, 180)
    v, f = tube([[sin(a) * 1.16, .68 + .06 * cos(a), -.1 + cos(a) * 1.12] for a in (.95 + (tau - 1.9) * i / 20 for i in range(21))], 0, 6, .07, flat=(1, .4), up=(0, 1, 0))
    add('goggle strap', v, f, RUBBER, 180)
    mouth('elf_mouth', -.42, [skin])
    model('elf_body')
    T = curve([(.36, .155, .125), (.42, .17, .14), (.52, .172, .14), (.62, .15, .12), (.69, .1, .09), (.74, .07, .07)], 18)
    v, f = loft([[V((sin(a) * rx, y, cos(a) * rz)) for a in (tau * k / 26 for k in range(26))] for y, rx, rz in T])
    add('jersey', v, f, TINT, 180)
    v, f = furring((0, .72, 0), .075, .026, 26, 7, lump=.03)
    add('jersey collar', v, f, TINT, 180)
    def vest(off):
        def fn(u, w):
            a = .2 + u * (tau - .4)
            y = .43 + w * .23
            q = T[min(18, int((y - .36) / .38 * 18))]
            return V((sin(a) * (q[1] + off), y, cos(a) * (q[2] + off)))
        return fn
    a, b = grid(vest(.034), 28, 6), grid(vest(.004), 28, 6, True)
    v, f = many(a, b, *[tube([list(vest(.018)(i / 28, w)) for i in range(29)], 0, 6, .019) for w in (0, 1)], *[tube([list(vest(.018)(u, i / 6)) for i in range(7)], 0, 6, .019) for u in (0, 1)])
    add('float vest', v, f, RUBBER, 180)
    v, f = many(*[tube([list(vest(.038)(i / 28, w)) for i in range(29)], 0, 5, .013, flat=(1, .3), up=(0, 1, 0)) for w in (.28, .72)])
    add('reflective tape', v, f, mat('tape', '#e8f0a8', .25), 180)
    v, f = tube([[sin(a) * .182, .415, cos(a) * .15] for a in (tau * k / 24 for k in range(24))], 0, 6, .022, (1, .5), True, up=(0, 1, 0))
    add('belt', v, f, BLACK, 60)
    v, f = many(box((.075, .05, .02), (0, .415, .16), bev=.006), *[box((.055, .07, .035), (x * .14, .4, .105), (0, x * .7, 0), .01) for x in (-1, 1)])
    add('buckle', v, f, GOLD)
    L = tube([[.075, .42, 0, .085], [.085, .3, .0, .078], [.09, .2, .0, .066]], 8, 14)
    v, f = both(L)
    v2, f2 = lathe([(.13, .34), (.155, .38), (.15, .42)], (0, 0, 0), 18)
    v, f = many((v, f), (v2, f2))
    add('trousers', v, f, mat('elf trousers', '#30405e', .9), 180)
    v, f = both(many(tube([[.09, .23, 0, .074], [.09, .12, 0, .064], [.09, .05, 0, .066]], 6, 14), tube([[.09, .05, -.03, .062], [.095, .05, .07, .064], [.1, .055, .16, .05], [.1, .1, .215, .028], [.1, .145, .2, .012]], 12, 12)))
    add('boots', v, f, SHOE, 180)
    v, f = both(many(ball((.1, .155, .19), .02, 10, 7), furring((.09, .225, 0), .06, .02, 18, 6)))
    add('bells and cuffs', v, f, GOLD, 180)
    model('brow')   # 中心在原點、沿 x，長度約 .5
    v, f = tube([[-.26, -.02, -.03, .03], [-.1, .025, .01, .062], [.08, .03, .01, .066], [.27, -.03, -.04, .015]], 12, 8, flat=(1, .7))
    add('brow', v, f, TINT, 180)


# ======================================================================
#  聖誕老人特寫（頭半徑 1）與身體（實際尺寸，頭中心在原點）
# ======================================================================
def hat(tilt=0., fluff=.2):
    out = []
    v, f = tube([[0, .66, -.02, .98], [0, .95, -.05, .95], [.05, 1.4, -.12, .76], [.2, 1.82, -.22, .53], [.52, 2.06, -.34, .36], [.88, 1.98, -.42, .25], [1.12, 1.7, -.44, .16]], 26, 26)
    v = [p + V((noise.noise(p * 2.2), noise.noise(p * 2.2 + V((9, 0, 0))), noise.noise(p * 2.2 + V((0, 9, 0))))) * .08 for p in v]
    out.append(add('hat', v, f, COAT, 180))
    v, f = furring((0, .62, .0), .96, .23, 52, 11, (.12, 0, 0), .2, freq=6)
    out.append(add('hat fur', v, f, FUR, 180))
    v, f = ball((1.17, 1.5, -.42), .29, 20, 14, lump=.22, freq=5)
    out.append(add('pompom', v, f, FUR, 180))
    sway = lambda p: p + V((.32, .1, .1)) * smo(1.1, 2.1, p.y + p.x * .8) * 1.0
    for o in out[::2]:
        keyed(o, {'sway': sway})


def santa():
    model('santa_head')
    P = [ball((0, 0, 0), (1, 1.02, .97), 28, 18), ball((0, -.09, 1.02), (.235, .2, .22), 14, 10), ball((0, .3, .76), (.5, .1, .17))]
    for x in (-1, 1):
        P += [ball((x * .5, -.2, .66), (.32, .25, .28)), ball((x * .99, -.02, -.02), (.12, .23, .17))]
    fused('skin', P, FACE, .045, 3000, 4, lambda p, n: mixc(sk, blush, max(bump(V((abs(p.x), p.y, p.z)), (.54, -.2, .9), .3) * .9, bump(p, (0, -.09, 1.2), .24) * .95)))
    B = [ball((0, -.72, .12), (.92, .62, .78), 26, 16), ball((0, -1.15, .26), (.66, .5, .56), 22, 14), ball((0, -.2, -.28), (1.06, .62, .74), 24, 14)]
    for layer, (n, y0, drop, rr) in enumerate(((15, -.42, .72, .17), (11, -.72, .78, .19), (7, -.98, .74, .17))):
        for i in range(n):
            a = (i / (n - 1) - .5) * (3.1 - layer * .5)
            x, z = sin(a), cos(a)
            R, w = (.93, .88, .74)[layer], (.84, .86, .8)[layer]
            s = .1 * sin(i * 2.7 + layer)
            top = y0 + (.38 * (1 - z) if layer == 0 else 0) - (.12 * z if layer == 0 else 0)
            B.append(tube([[x * R, top, .1 + z * w * .92, rr * .8], [x * R * 1.03 + s * .4, top - drop * .35, .13 + z * w, rr], [x * R * .84 + s, top - drop * .72, .13 + z * w * .88, rr * .8], [x * R * .62 + s * 1.6, top - drop - .1 * z, .14 + z * w * .78, .02]], 11, 9))
    ob = fused('beard', B, FUR, .038, 7000, 1)
    drop = lambda p: p + V((0, -.13, .0)) * smo(-.5, -.75, p.y) * smo(-.1, .35, p.z)
    keyed(ob, {'open': drop})
    v, f = both(tube([[0, -.33, 1.07, .13], [.2, -.39, 1.1, .2], [.46, -.48, .98, .17], [.68, -.44, .8, .1], [.82, -.28, .7, .02]], 16, 11))
    v = [p * (1 + .018 * noise.noise(V((p.x * 4, p.y * 16, p.z * 4)))) for p in v]
    add('moustache', v, f, FUR, 180)
    v, f = ball((0, -.62, .8), (.19, .03, .05), 16, 10)
    keyed(add('mouth', v, f, MOUTHM, 180), {'open': lambda p: V((p.x * 1.15, -.66 + (p.y + .62) * 4.6, .93 + (p.z - .8) * 1.6))})
    v, f = both(tube([[.1, .42, .96, .05], [.3, .56, .95, .13], [.52, .6, .82, .12], [.76, .46, .64, .02]], 12, 9))
    v = [p * (1 + .03 * noise.noise(p * 9)) for p in v]
    keyed(add('brows', v, f, FUR, 180), {'open': lambda p: p + V((0, .06, 0))})
    hat()
    model('cap')
    hat()
    model('santa_shades')  # 實際尺寸，和 santa_head 同一個原點（頭半徑 .34）
    o = [(-.118, .052), (-.06, .068), (.04, .068), (.112, .052), (.122, .02), (.1, -.05), (.045, -.092), (-.02, -.09), (-.08, -.055), (-.112, .0)]
    C = curve([(x, y) for x, y in o] + [o[0]], 40)[:-1]
    G, F = [], []
    for s in (-1, 1):
        at = lambda x, y, off: V((s * (.139 + x * cos(.24)), .045 + y, .372 + off - x * sin(.24) * 1.0 - .05 * (x * x + y * y) * 6))
        rim = [at(x, y, 0) for x, y in C]
        cen = at(0, 0, .012)
        n = len(rim)
        mid = [at(x * .6, y * .6, .008) for x, y in C]
        v = [cen] + mid + rim
        f = [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)] + [(1 + k, 1 + (k + 1) % n, 1 + n + (k + 1) % n, 1 + n + k) for k in range(n)]
        G.append((v, f if s < 0 else [tuple(reversed(q)) for q in f]))
        F += [tube([list(p) for p in rim], 0, 6, .0075, closed=True), tube([[s * .25, .08, .335], [s * .33, .075, .22], [s * .35, .06, .0], [s * .345, .01, -.05]], 9, 6, .007)]
    ob = add('lenses', *many(*G), SHADE, 180)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    for q in bm.faces:
        if q.normal.y > 0:  # Blender 的 -Y 是臉的前方
            q.normal_flip()
    bm.to_mesh(ob.data)
    bm.free()
    F += [tube([[-.035, .085, .375], [0, .1, .385], [.035, .085, .375]], 6, 6, .007), tube([[-.03, .055, .37], [0, .06, .382], [.03, .055, .37]], 6, 6, .006)]
    v, f = many(*F)
    add('frame', v, f, GOLD, 180)

    model('santa_body')
    T = curve([(-1.68, .7, .6, -.03), (-1.5, .69, .6, -.03), (-1.23, .66, .58, -.02), (-1.0, .68, .57, -.02), (-.8, .63, .49, -.04), (-.62, .52, .37, -.06), (-.5, .33, .27, -.06), (-.42, .24, .22, -.05)], 26)
    v, f = loft([[V((sin(a) * rx * (1 + .012 * sin(a * 9 + y * 9)), y, cz + cos(a) * rz * (1 + .01 * sin(a * 7 - y * 11)))) for a in (tau * k / 40 for k in range(40))] for y, rx, rz, cz in T])
    add('coat', v, f, COAT, 180)
    at = lambda y: next([p + (q - p) * (y - a[0]) / (b[0] - a[0]) for p, q in zip(a, b)] for a, b in zip(T, T[1:]) if a[0] <= y <= b[0])
    v, f = tube([[0, y, at(y)[3] + at(y)[2] + .015, .1] for y in (-1.62, -1.45, -1.3, -1.15, -1.0, -.85, -.7, -.58)], 26, 10, flat=(.5, 1), up=(0, 0, 1))
    v = [p + V((1, .6, 1)) * .016 * noise.noise(p * 15) for p in v]
    add('placket', v, f, FUR, 180)
    v, f = many(furring((0, -.47, .0), .33, .12, 46, 10, (.12, 0, 0), .2, sq=(1, .9), freq=6), furring((0, -1.66, -.03), .66, .12, 60, 9, lump=.2, sq=(1, .87), freq=7))
    add('fur trim', v, f, FUR, 180)
    v, f = tube([[sin(a) * .71, -1.23, -.02 + cos(a) * .66] for a in (tau * k / 44 for k in range(44))], 0, 8, .085, (.95, .28), True, up=(0, 1, 0))
    add('belt', v, f, BLACK, 50)
    model('buckle')  # 中心在原點，朝 +z
    v, f = many(box((.36, .055, .06), (0, .125, 0), bev=.018, seg=2), box((.36, .055, .06), (0, -.125, 0), bev=.018, seg=2), box((.055, .28, .06), (.155, 0, 0), bev=.018, seg=2), box((.055, .28, .06), (-.155, 0, 0), bev=.018, seg=2), box((.2, .035, .05), (.05, 0, .012), bev=.012, seg=2))
    add('buckle', v, f, GOLD, 40)
    model('santa_leg')  # 髖部在原點
    v, f = tube([[0, .16, -.02, .2], [0, 0, 0, .235], [.01, -.22, .01, .215], [.02, -.42, .01, .2], [.02, -.52, .01, .17]], 14, 18)
    v = [p + V((1, 0, 1)) * .014 * noise.noise(p * 9) for p in v]
    add('trousers', v, f, COAT, 180)
    v, f = furring((.02, -.5, .01), .165, .062, 30, 9, lump=.2)
    add('boot fur', v, f, FUR, 180)
    v, f = many(tube([[.02, -.48, .01, .165], [.02, -.66, .01, .15], [.02, -.8, .02, .155]], 8, 16), tube([[.02, -.82, -.06, .13], [.02, -.82, .08, .145], [.02, -.83, .24, .125], [.02, -.84, .32, .07]], 10, 14))
    add('boot', v, f, BLACK, 180)
    v, f = many(box((.27, .05, .5), (.02, -.93, .1), bev=.02), box((.24, .06, .14), (.02, -.9, -.1), bev=.015))
    add('boot sole', v, f, RUBBER, 40)


# ======================================================================
#  客廳
# ======================================================================
def plank(c0, c1, s=1.):
    a, b = lin(c0), lin(c1)
    return lambda p, n: [x * (1 + .16 * noise.noise(V((p.x * 9 * s, p.y * 9 * s, p.z * 1.2 * s)))) for x in mixc(a, b, noise.cell(V((p.x * 2.4 * s + 50.01, 0, math.floor(p.z * .45 * s + p.x * 1.3)))) % 1)]


def flooring(name, x0, x1, z0, z1, w, c0, c1):
    B = []
    x, i = x0, 0
    while x < x1 - .01:
        z = z0 - (i % 3) * .7
        while z < z1:
            L = 2.1
            a, b = max(z, z0), min(z + L, z1)
            if b - a > .05:
                B.append(box((w - .012, .06, b - a - .012), (x + w / 2, -.03, (a + b) / 2)))
            z += L
        x, i = x + w, i + 1
    v, f = box((x1 - x0, .02, z1 - z0), ((x0 + x1) / 2, -.03, (z0 + z1) / 2))
    add(name + ' gaps', v, f, mat('floor gap', '#24140c', .9), 0)
    v, f = many(*B)
    cs = {}
    c0, c1 = lin(c0), lin(c1)

    def fn(p, n):
        k = (math.floor((p.x - x0) / w), math.floor((p.z + ((math.floor((p.x - x0) / w)) % 3) * .7 - z0) / 2.1))
        if k not in cs:
            cs[k] = random.random()
        return [x * (.94 + .06 * sin(p.z * 5 + cs[k] * 9)) for x in mixc(c0, c1, cs[k])]
    add(name, v, f, OAK, 30, fn)


def brick(p, n):
    k = noise.cell(V((p.x * 3.1, p.y * 6.3 + .2, p.z * 3.3))) % 1
    return [x * (.85 + .3 * k) for x in mixc(lin('#8c4334'), lin('#a55a45'), k)]


def room():
    model('room')
    flooring('floor', -4.5, 4.5, -3.2, 4.6, .3, '#6a3f26', '#8a5836')
    wall0, wall1 = lin('#33506e'), lin('#3c5b7b')
    # 直條壁紙：每面牆是一片連續的網格，條紋交界處放兩排靠近的頂點，顏色才會俐落
    def paper(place, n, flip):
        t = [(i * .3 + d, i % 2) for i in range(n) for d in (.006, .294)]
        v = [V(place(a, y)) for a, _ in t for y in (.9, 8.4)]
        f = [(k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1) for k in range(len(t) - 1)]
        return v, [tuple(reversed(q)) for q in f] if flip else f
    v, f = many(paper(lambda a, y: (-4.5 + a, y, -3.1), 30, False), paper(lambda a, y: (-3.4, y, -3.1 + a), 27, True), paper(lambda a, y: (3.4, y, -3.1 + a), 27, False))
    add('wallpaper', v, f, WALLP, 0, lambda p, n: mixc(wall0, wall1, math.floor(((p.x + 4.5) if p.z < -3.099 and abs(p.x) != 3.4 else (p.z + 3.1)) / .3) % 2))
    W = [box((9, .9, .05), (0, .45, -3.1)), box((9, .1, .12), (0, .94, -3.07), bev=.02), box((9, .2, .09), (0, .1, -3.07), bev=.02)]
    W += [box((.52, .46, .04), (-4.2 + i * .62, .53, -3.065), bev=.018) for i in range(14)]
    for s in (-1, 1):
        W += [box((.05, .9, 7.7), (s * 3.4, .45, .7)), box((.12, .1, 7.7), (s * 3.37, .94, .7), bev=.02), box((.09, .2, 7.7), (s * 3.37, .1, .7), bev=.02)] + [box((.04, .46, .52), (s * 3.365, .53, -2.7 + i * .62), bev=.018) for i in range(12)]
    v, f = many(*W)
    add('panelling', v, f, TRIM, 30)
    # 窗：玻璃是 JS 的貼圖平面（中心 -1.95, 2.5）
    X, Y = -1.95, 2.5
    F = [box((1.8, .13, .16), (X, Y + .88, -3.02), bev=.025), box((1.96, .1, .3), (X, Y - .9, -2.97), bev=.025), box((.13, 1.8, .14), (X - .8, Y, -3.02), bev=.025), box((.13, 1.8, .14), (X + .8, Y, -3.02), bev=.025), box((.05, 1.7, .07), (X, Y, -3.03), bev=.01), box((1.5, .05, .07), (X, Y, -3.03), bev=.01)]
    v, f = many(*F)
    add('window frame', v, f, TRIM, 30)
    v, f = tube([[X - 1.25, Y + 1.05, -2.9], [X + 1.25, Y + 1.05, -2.9]], 1, 8, .028)
    v, f = many((v, f), ball((X - 1.27, Y + 1.05, -2.9), .05, 10, 7), ball((X + 1.27, Y + 1.05, -2.9), .05, 10, 7))
    add('curtain rod', v, f, GOLD, 60)
    for s in (-1, 1):
        def drape(u, w):
            pinch = 1 - .5 * math.exp(-((w - .42) / .16) ** 2)
            return V((X + s * (1.18 - (1 - u) * .5 * pinch), Y + 1.04 - 2.15 * (1 - w), -2.9 + .05 * sin(u * 30) * (.5 + .5 * pinch)))
        v, f = grid(drape, 30, 12, s < 0)
        ob = add('curtain', v, f, COAT, 180)
        ob.modifiers.new('thick', 'SOLIDIFY').thickness = .012
        v, f = tube([[X + s * 1.2, Y - .22, -2.86], [X + s * 1.04, Y - .2, -2.78], [X + s * .9, Y - .22, -2.86]], 8, 7, .03)
        add('curtain tie', v, f, GOLD, 180)
    # 壁爐，爐口朝 -x，中心 z = -1.2
    B = []
    for row in range(33):
        y = .06 + row * .135
        for k in range(-1, 8):
            z = -2.42 + (k + (row % 2) * .5) * .36
            if z < -2.45 or z > .06:
                continue
            if abs(z + 1.2) < .78 and y < 1.32:
                continue
            B.append(box((.1, .118, .34), (2.8 + random.uniform(-.008, .008), y, z)))
    for s, z0 in ((-1, -2.62), (1, .22)):
        for row in range(33):
            B.append(box((.62, .118, .1), (3.1, .06 + row * .135, z0 - s * 0.0)))
    v, f = many(*B)
    add('bricks', v, f, BRICK, 0, brick)
    v, f = many(box((.6, 4.5, .86), (3.12, 2.25, -2.2)), box((.6, 4.5, .86), (3.12, 2.25, -.2)), box((.6, 3.2, 1.3), (3.12, 2.95, -1.2)))
    add('mortar', v, f, mat('mortar', '#c9b8a4', 1), 0)
    v, f = many(box((.05, 1.5, 1.5), (3.38, .7, -1.2)), box((.7, .05, 1.5), (3.1, .02, -1.2)), box((.6, .06, 1.3), (3.1, 1.36, -1.2)), box((.6, 1.4, .05), (3.1, .7, -1.88)), box((.6, 1.4, .05), (3.1, .7, -.52)))
    add('firebox', v, f, SOOTM, 0)
    v, f = many(box((.16, .2, 1.72), (2.76, 1.36, -1.2), bev=.02), *[box((.16, 1.3, .2), (2.76, .65, -1.2 + s * .78), bev=.02) for s in (-1, 1)], box((.62, .1, 2.3), (2.62, .05, -1.2), bev=.025))
    add('hearth stone', v, f, STONE, 30, lambda p, n: [x * (1 + .12 * noise.noise(p * 7)) for x in lin('#b9ab98')])
    v, f = many(box((.52, .14, 3.0), (2.78, 2.16, -1.2), bev=.03), box((.4, .09, 2.8), (2.82, 2.05, -1.2), bev=.02), *[box((.24, .3, .16), (2.75, 1.86, -1.2 + s * 1.12), (0, 0, 0), .03) for s in (-1, 1)])
    add('mantel', v, f, WOOD, 30)
    lg = [tube([[3.1 + dx, y, z0, .085], [3.1 + dx * .4, y + .01, z1, .08]], 1, 10) for dx, y, z0, z1 in ((-.12, .15, -1.62, -.8), (.1, .15, -1.55, -.75), (-.02, .29, -1.5, -.88))]
    v, f = many(*lg)
    add('logs', v, f, WOODD, 40)
    v, f = many(*[tube([[2.88, .12, z], [2.88, .3, z]], 1, 6, .016) for z in (-1.6, -1.4, -1.2, -1.0, -.8)], tube([[2.88, .12, -1.7], [2.88, .12, -.7]], 1, 6, .018), tube([[2.88, .28, -1.7], [2.88, .28, -.7]], 1, 6, .018))
    add('grate', v, f, RUBBER, 60)
    # 壁爐架上的東西
    v, f = many(lathe([(.15, 0), (.16, .04), (.13, .07), (.13, .3), (.16, .33), (.02, .42)], (2.74, 2.23, -1.2), 20))
    add('clock case', v, f, WOODD, 40)
    v, f = lathe([(.001, 0), (.1, 0), (.1, .02), (.001, .022)], (2.61, 2.42, -1.2), 20, (0, 0, pi / 2))
    add('clock face', v, f, WAX, 40)
    v, f = many(tube([[2.585, 2.42, -1.2], [2.585, 2.49, -1.2]], 1, 5, .006), tube([[2.585, 2.42, -1.2], [2.585, 2.44, -1.155]], 1, 5, .006), furring((2.6, 2.42, -1.2), .102, .012, 22, 6, (0, 0, pi / 2), 0))
    add('clock hands', v, f, GOLD, 60)
    v, f = many(*[lathe([(.05, 0), (.03, .03), (.028, .16 + .05 * i)], (2.74, 2.23, z), 10) for i, z in enumerate((-2.2, -2.02, -.3))])
    add('candles', v, f, WAX, 50)
    v, f = many(*[tube([[2.74, 2.4 + .05 * i, z, .004], [2.74, 2.43 + .05 * i, z, .017], [2.74, 2.49 + .05 * i, z, .002]], 5, 7) for i, z in enumerate((-2.2, -2.02, -.3))])
    add('candle flames', v, f, FLAMEC, 180)
    # 書櫃（後牆右側）
    bx = 2.02
    v, f = many(box((1.1, .06, .34), (bx, 2.62, -2.93), bev=.01), *[box((1.0, .045, .32), (bx, y, -2.93)) for y in (.12, .7, 1.28, 1.86)], *[box((.06, 2.6, .34), (bx + s * .52, 1.32, -2.93), bev=.01) for s in (-1, 1)], box((1.0, 2.5, .03), (bx, 1.3, -3.08)))
    add('bookcase', v, f, WOODD, 30)
    bk, cols = [], []
    for y in (.15, .73, 1.31, 1.89):
        x = bx - .46
        while x < bx + .4:
            w, h = random.uniform(.035, .08), random.uniform(.3, .45)
            if random.random() < .88:
                bk.append(box((w * .94, h, .22), (x + w / 2, y + h / 2, -2.9), (0, 0, random.choice((0, 0, 0, .06))), .006))
            x += w
    v, f = many(*bk)
    add('books', v, f, BOOK, 30, lambda p, n: lin(('#8c2f2f', '#2f5a4a', '#c79a4a', '#3b4a78', '#6a3f5c', '#b86a3a', '#dcd2bb')[int(abs(noise.cell(V((p.x * 17, math.floor(p.y / .58 + .75), 0)))) * 97) % 7]))
    # 木柴籃
    v, f = many(lathe([(.17, 0), (.22, .1), (.24, .3), (.25, .33), (.22, .32), (.19, .1)], (2.5, 0, .45), 18), tube([[2.27, .3, .45], [2.35, .58, .45], [2.5, .66, .45], [2.65, .58, .45], [2.73, .3, .45]], 12, 6, .02))
    add('basket', v, f, ROPE, 60)
    v, f = many(*[tube([[2.4 + i * .07, .1, .4 + .05 * (i % 2)], [2.36 + i * .09, .5 + .05 * (i % 3), .38 + .06 * (i % 2)]], 1, 8, .05) for i in range(4)])
    add('firewood', v, f, WOOD, 40)
    # 地毯
    def rugc(p, n):
        r = math.hypot(p.x, p.z - .2)
        c = '#a5342f' if r < .5 else '#e9dcc0' if r < .6 else '#8f2a2a' if r < 1.32 else '#e9dcc0' if r < 1.48 else '#2f4a63' if r < 1.62 else '#a5342f'
        return [x * (1 + .12 * noise.noise(p * 30)) for x in lin(c)]
    rr = [0, .25, .49, .51, .59, .61, .9, 1.31, 1.33, 1.47, 1.49, 1.61, 1.63, 1.74, 1.78]
    n = 56
    v = [V((sin(tau * j / n) * r, .03 if r < 1.76 else .004, .2 + cos(tau * j / n) * r)) for r in rr[1:] for j in range(n)] + [V((0, .03, .2))]
    f = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(rr) - 2) for j in range(n)] + [(len(v) - 1, j, (j + 1) % n) for j in range(n)]
    add('rug', v, f, RUG, 180, rugc)
    model('fire')   # 原點在爐床中央 (3.05, .3, -1.2)
    for m, k in ((FLAME, 1.), (FLAMEC, .58)):
        v, f = many(*[tube([[x - (.03 if k < 1 else 0), -.04, z, .1 * k * s], [x - .02 - (.03 if k < 1 else 0), .12 * s * k, z + .02, .12 * k * s], [x + .01, .34 * s * k, z - .02, .055 * k * s], [x, .56 * s * k, z + .02, .003]], 9, 9) for x, z, s in ((-.06, -.24, .9), (0, -.02, 1.2), (-.04, .22, .85), (.06, .1, 1.0), (.05, -.14, 1.05))])
        add('flames', v, f, m, 180)
    model('festive')  # 結尾才掛上：壁爐花環與聖誕襪
    G = [V((2.5, 2.12 - .34 * sin(pi * ((k / 40 * 3) % 1)) * 1.0, -2.65 + 2.9 * k / 40)) for k in range(41)]
    v, f = tube([[*p, .07] for p in G], 60, 9)
    v = [p + V((noise.noise(p * 23), noise.noise(p * 23 + V((5, 0, 0))), noise.noise(p * 23 + V((0, 5, 0))))) * .1 for p in v]
    add('garland', v, f, LEAF, 0)
    v, f = many(*[ball(G[k] + V((-.07, -.03, 0)), .042, 10, 7) for k in range(2, 40, 4)])
    add('garland balls', v, f, REDG, 60)
    bulbs('garland bulbs', [G[k] + V((-.08, .03, .02)) for k in range(0, 41, 2)], .02)
    for z, c in ((-1.95, COAT), (-1.2, TEAL), (-.45, COAT)):
        v, f = tube([[2.48, 1.98, z, .085], [2.48, 1.75, z, .08], [2.47, 1.6, z + .02, .085], [2.46, 1.53, z + .1, .08], [2.46, 1.51, z + .2, .06], [2.46, 1.51, z + .24, .02]], 14, 12, flat=(1, .6), up=(0, 0, 1))
        add('stocking', v, f, c, 180)
        v, f = furring((2.48, 1.97, z), .07, .035, 22, 7, sq=(.7, 1.05))
        add('stocking cuff', v, f, FUR, 180)


def tree(name, snowy):
    model(name)   # 高約 10，原點在樹幹底
    v, f = tube([[0, 0, 0, .42], [0, 3, 0, .3], [0, 9, 0, .05]], 6, 9)
    add('trunk', v, f, WOODD, 60)
    P = []
    n = 9
    for i in range(n):
        t = i / (n - 1)
        y, r = 2.0 + 7.4 * t ** .92, 3.1 * (1 - t) ** .85 + .28
        m = 11 if i < 5 else 8
        for j in range(m):
            a = tau * (j + .5 * (i % 2)) / m + random.uniform(-.09, .09)
            L = r * random.uniform(.9, 1.08)
            d = V((sin(a), 0, cos(a)))
            P.append(tube([[*(V((0, y + .55, 0)) + d * .05), .3 + .3 * (1 - t)], [*(V((0, y + .2, 0)) + d * L * .45), .42 * (1 - t) + .22], [*(V((0, y - .32, 0)) + d * L * .85), .24 * (1 - t) + .1], [*(V((0, y - .38, 0)) + d * L * 1.08), .02]], 5, 7, flat=(.5, 1.25), up=(0, 1, 0)))
    P.append(tube([[0, 9, 0, .3], [0, 9.8, 0, .12], [0, 10.3, 0, .01]], 4, 7))
    v, f = many(*P)
    v = [p + V((noise.noise(p * 1.7), noise.noise(p * 1.7 + V((7, 0, 0))) * .6, noise.noise(p * 1.7 + V((0, 7, 0))))) * .22 for p in v]
    a, b, c = lin('#17402f'), lin('#2f6d4b'), lin('#eef4ff')

    def fn(p, n):
        k = mixc(a, b, smo(.3, 3, math.hypot(p.x, p.z)) * .7 + noise.noise(p * 3) * .3)
        return mixc(k, c, smo(.25, .75, n.y + noise.noise(p * 1.3) * .35) * smo(.3, 1.2, math.hypot(p.x, p.z) + p.y * .12)) if snowy else k
    add('needles', v, f, NEEDLE, 180, fn)
    if not snowy:
        v, f = many(lathe([(1.0, 0), (1.25, .15), (1.35, 1.5), (1.45, 1.6), (1.3, 1.7), (.2, 1.6)], (0, -.3, 0), 18))
        add('pot', v, f, REDG, 40)
        model('ornaments')
        cs = {k: [] for k in (REDG, GOLD, BLUE, WHITE)}
        for i in range(46):
            t = (i + .5) / 46
            y, a = 1.9 + 7.0 * t, i * 2.399
            r = 2.95 * (1 - t) ** .85 + .25
            cs[(REDG, GOLD, BLUE, WHITE)[i % 4]].append(ball((sin(a) * r, y - .1, cos(a) * r), .2, 10, 7))
        for m, q in cs.items():
            v, f = many(*q)
            add('baubles', v, f, m, 180)
        bulbs('tree lights', [(sin(i * .72) * (3.0 * (1 - i / 90) ** .85 + .3), 1.8 + 7.4 * i / 90, cos(i * .72) * (3.0 * (1 - i / 90) ** .85 + .3)) for i in range(90)], .09)
        s = [V((0, 10.7, s_ * .28)) for s_ in (1, -1)] + [V((sin(tau * k / 10) * (.85 if k % 2 == 0 else .36), 10.7 + cos(tau * k / 10) * (.85 if k % 2 == 0 else .36), 0)) for k in range(10)]
        fc = [(0, 2 + (k + 1) % 10, 2 + k) for k in range(10)] + [(1, 2 + k, 2 + (k + 1) % 10) for k in range(10)]
        fixnormals(add('star', s, fc, GLOWW, 0))


def windowwall():
    model('window_wall')  # 屋外看進去：窗洞 x ±1.62、y .42～2.62，牆在 z = 1.5
    L, E = [], []
    y, i = -1.0, 0
    while y < 4.5:
        r = .185
        if .4 < y < 2.64:
            for s in (-1, 1):
                L.append(tube([[s * 1.66, y, 1.5], [s * 6.2, y, 1.5]], 6, 12, r))
        else:
            L.append(tube([[-6.2, y, 1.5], [6.2, y, 1.5]], 14, 12, r))
        y += .345
    v, f = many(*L)
    v = [p + V((0, 1, 1)) * .012 * noise.noise(V((p.x * 1.3, p.y * 9, p.z * 9))) for p in v]
    add('logs', v, f, KNIT, 60, lambda p, n: [x * (1 + .22 * noise.noise(V((p.x * 1.1, p.y * 30, p.z * 30)))) for x in lin('#74482c')])
    F = [box((3.6, .2, .3), (0, 2.68, 1.6), bev=.03), box((3.8, .16, .46), (0, .4, 1.64), bev=.03), box((.09, 2.2, .1), (0, 1.52, 1.62), bev=.015)]
    F += [box((.2, 2.4, .28), (s * 1.66, 1.52, 1.6), bev=.03) for s in (-1, 1)]
    v, f = many(*F)
    add('frame', v, f, TRIM, 30)
    v, f = many(*[box((.62, 2.3, .1), (s * 2.12, 1.52, 1.74), bev=.02) for s in (-1, 1)], *[box((.5, .1, .06), (s * 2.12, y, 1.81), bev=.015) for s in (-1, 1) for y in (.75, 2.3)])
    add('shutters', v, f, GREEN, 30)
    v, f = many(tube([[-1.85, .5, 1.7, .05], [-1.2, .54, 1.7, .11], [-.3, .55, 1.72, .12], [.6, .54, 1.7, .1], [1.3, .55, 1.72, .12], [1.86, .5, 1.7, .05]], 26, 10, flat=(.75, 1.35), up=(0, 1, 0)), tube([[-1.75, 2.8, 1.66, .04], [-.8, 2.84, 1.66, .1], [.5, 2.83, 1.66, .08], [1.75, 2.8, 1.66, .04]], 20, 9, flat=(.7, 1.2), up=(0, 1, 0)))
    v = [p + V((0, 1, 1)) * .03 * noise.noise(p * 4) for p in v]
    add('snow', v, f, SNOWM, 180)
    v, f = grid(lambda u, w: V((-6.5 + u * 13, .1 + .32 * smo(.35, 0, w) + .1 * noise.noise(V((u * 9, w * 4, 2))), 1.6 + w * 5)), 40, 14, True)
    ob = add('snow ground', v, f, SNOWM, 180)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    if sum(q.normal.z for q in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()

# ======================================================================
#  小道具
# ======================================================================
def props():
    model('plush')  # 和馴鹿同樣的尺寸與方向（面向 -z，高約 2.6），站著的布偶
    a, b = lin('#a9713f'), lin('#e8d3b0')
    P = [ball((0, 1.2, .1), (.55, .6, .78), 20, 14), ball((0, 2.05, -.62), (.54, .5, .52), 20, 14), ball((0, 1.82, -1.08), (.36, .29, .32), 16, 10), tube([[0, 1.4, -.2, .42], [0, 1.95, -.55, .38]], 5, 14)]
    for x in (-1, 1):
        P += [tube([[x * .32, 1.0, z, .24], [x * .36, .5, z * 1.12, .23], [x * .37, .2, z * 1.15, .25]], 6, 12) for z in (-.42, .55)]
        P += [tube([[x * .4, 2.3, -.5, .13], [x * .72, 2.4, -.42, .17], [x * .98, 2.28, -.38, .05]], 7, 10, flat=(1, .5), up=(0, 1, 0))]
    P.append(ball((0, 1.65, .85), (.15, .2, .15), 10, 8))
    fused('plush', P, KNIT, .055, 2600, 4, lambda p, n: [x * (1 + .12 * noise.noise(p * 16)) for x in mixc(a, b, max(smo(-.85, -1.05, p.z) * smo(2.2, 2.0, p.y) * smo(1.4, 1.5, p.y), smo(.32, .2, p.y), smo(-.3, -.8, n.y) * .8 * smo(.7, .9, p.y)))])
    v, f = both(many(tube([[.22, 2.45, -.5, .1], [.42, 2.8, -.45, .1], [.55, 3.1, -.5, .085], [.5, 3.34, -.55, .06]], 9, 9), tube([[.42, 2.82, -.45, .085], [.7, 2.98, -.5, .07]], 4, 8), tube([[.52, 3.02, -.48, .08], [.78, 3.24, -.52, .06]], 4, 8), ball((.5, 3.36, -.55), .062, 8, 6), ball((.71, 2.99, -.5), .072, 8, 6), ball((.79, 3.25, -.52), .062, 8, 6)))
    add('felt antlers', v, f, KNIT, 180, lambda p, n: lin('#d9b98a'))
    v, f = ball((0, 1.98, -1.4), (.17, .15, .13), 14, 10)
    add('nose', v, f, REDG, 180)
    v, f = both(ball((.24, 2.2, -1.06), (.085, .095, .06), 12, 8))
    add('button eyes', v, f, EYE, 180)
    v, f = furring((0, 1.62, -.42), .42, .13, 30, 8, (.75, 0, 0), .08)
    add('scarf', v, f, COAT, 180)
    v, f = tube([[.25, 1.5, -.8, .12], [.36, 1.2, -.92, .15], [.4, .85, -.9, .15]], 7, 8, flat=(.35, 1), up=(0, 0, -1))
    add('scarf end', v, f, COAT, 180)
    # 禮物盒（打開的）
    model('box_open')
    wall = [box((.62, .4, .02), (0, .2, z * .24), bev=.004) for z in (-1, 1)] + [box((.02, .4, .5), (x * .3, .2, 0), bev=.004) for x in (-1, 1)] + [box((.6, .02, .48), (0, .01, 0))]
    v, f = many(*wall)
    add('paper', v, f, PAPER, 30)
    v, f = many(*[box((.11, .404, .012), (0, .2, z * .252)) for z in (-1, 1)], *[box((.012, .404, .11), (x * .313, .2, 0)) for x in (-1, 1)])
    add('ribbon', v, f, CREAM, 30)
    P = []
    for i in range(16):  # 皺紋紙
        a = tau * i / 16
        P.append(tube([[sin(a) * .2, .3, cos(a) * .15, .07], [sin(a) * .27, .41, cos(a) * .205, .06], [sin(a + .1) * .3, .47 + .03 * sin(i * 3), cos(a + .1) * .235, .004]], 4, 5, flat=(.3, 1), up=(sin(a), 0, cos(a))))
    v, f = many(*P)
    add('tissue', v, f, WHITE, 30)
    model('box_lid')
    v, f = box((.68, .1, .56), bev=.008)
    add('paper', v, f, PAPER, 30)
    w = [box((.11, .105, .566)), box((.686, .105, .11))]
    for a, k in ((.35, 1), (.35 + pi, 1), (.35 + pi / 2, .75), (.35 - pi / 2, .75)):
        M = Matrix.Rotation(a, 3, 'Y')
        q = tube([[0, .06, 0, .02], [.07 * k, .15 * (.5 + .5 * k), 0, .045], [.15 * k, .16 * (.5 + .5 * k), 0, .05], [.18 * k, .1, 0, .048], [.09 * k, .062, 0, .035], [0, .06, 0, .02]], 22, 10, flat=(.16, 1), up=(0, 0, 1))
        w.append(([M @ p for p in q[0]], q[1]))
    w.append(ball((0, .085, 0), (.04, .034, .04), 12, 8))
    v, f = many(*w)
    add('ribbon', v, f, CREAM, 80)
    model('mug')   # 杯心在原點，把手在 +x
    v, f = many(lathe([(.07, -.085), (.082, -.078), (.088, 0), (.09, .085), (.084, .09), (.078, .082), (.076, .05)], (0, 0, 0), 26), tube([[.083, .05, 0], [.14, .045, 0], [.145, -.02, 0], [.082, -.045, 0]], 10, 8, .014))
    add('mug', v, f, WAX, 50)
    v, f = lathe([(.0765, .055), (.0765, .058), (.001, .058)], (0, 0, 0), 24)
    add('cocoa', v, f, COCOA, 40)
    v, f = many(*[box((.03, .025, .03), (x, .066, z), (.2, x * 20, .1), .007) for x, z in ((.02, .02), (-.03, .01), (.0, -.035))])
    add('marshmallows', v, f, FUR, 60)
    v, f = many(*[ball((sin(a) * .0895, -.0 + .0, cos(a) * .0895), (.012, .018, .012), 6, 4) for a in (tau * k / 14 for k in range(14))])
    add('mug dots', v, f, REDG, 180)
    model('pencil')  # 筆尖在原點，沿 +y
    v, f = lathe([(.035, .1), (.035, .62), (.036, .62)], (0, 0, 0), 6)
    add('pencil', v, f, PENCIL, 20)
    v, f = lathe([(.009, .025), (.035, .1)], (0, 0, 0), 10)
    add('pencil wood', v, f, LEADW, 40)
    v, f = lathe([(.001, 0), (.01, .028)], (0, 0, 0), 8)
    add('lead', v, f, COAL, 60)
    v, f = lathe([(.037, .62), (.037, .68)], (0, 0, 0), 12)
    add('ferrule', v, f, GOLD, 40)
    v, f = lathe([(.034, .68), (.034, .73), (.02, .75), (.001, .755)], (0, 0, 0), 12)
    add('eraser', v, f, ROSY, 50)
    model('flashlight')  # 沿 +z 照
    R = (pi / 2, 0, 0)
    v, f = lathe([(.001, -.38), (.1, -.38), (.11, -.35), (.11, .16), (.13, .2)], (0, 0, 0), 20, R)
    add('barrel', v, f, RUBBER, 40)
    v, f = many(lathe([(.13, .2), (.17, .3), (.175, .4), (.15, .4), (.14, .33)], (0, 0, 0), 22, R), box((.05, .03, .1), (0, .115, .02), bev=.01))
    add('head', v, f, REDG, 40)
    v, f = lathe([(.15, .36), (.001, .365)], (0, 0, 0), 20, R)
    add('lens', v, f, FLAMEC, 40)
    model('board')   # 軟木板框，內面 2.5 x 1.95，中心在原點，朝 +z
    v, f = many(box((2.72, .13, .1), (0, 1.0, 0), bev=.025), box((2.72, .13, .1), (0, -1.0, 0), bev=.025), box((.13, 2.0, .1), (1.3, 0, 0), bev=.025), box((.13, 2.0, .1), (-1.3, 0, 0), bev=.025))
    add('board frame', v, f, WOOD, 30)
    pin = [((180, 215), REDG), ((720, 205), GOLD), ((200, 500), BLUE), ((710, 500), REDG), ((450, 280), GOLD), ((450, 58), REDG)]
    q = lambda x, y, z=.03: V(((x / 900 - .5) * 2.5, -(y / 700 - .5) * 1.95, z))
    for (x, y), m in pin:
        v, f = many(ball(q(x, y, .06), .028, 10, 7), tube([list(q(x, y, 0)), list(q(x, y, .05))], 1, 6, .01))
        add('pin', v, f, m, 180)
    v, f = many(*[tube([list(q(450, 280, .05)), list((q(450, 280, .05) + q(x, y, .05)) / 2 + V((0, -.035, 0))), list(q(x, y, .05))], 8, 5, .007) for (x, y), m in pin[:4]])
    add('red string', v, f, REDG, 180)
    model('table')   # 寫信、讀信時的木桌面
    flooring('table top', -6, 6, -3, 3, .5, '#7a4c30', '#94613c')
    model('jbd')     # 噴流擋板，原點在底部中央，朝 -z
    M = Matrix.Rotation(-.75, 3, 'X')
    pl = [box((1.75, 3.3, .16), M @ V((-2.8 + i * 1.86, 1.65, 0)), (-.75, 0, 0), .03) for i in range(4)]
    v, f = many(*pl)
    add('panels', v, f, NAVY, 30, lambda p, n: [x * (.8 + .3 * noise.noise(p * 1.4)) for x in lin('#565c66')])
    v, f = many(*[tube([[x, .1, 2.2], [x, 1.7, 1.45]], 1, 8, .09) for x in (-3.2, -1.4, 1.4, 3.2)])
    add('struts', v, f, STEEL, 60)


# ======================================================================
#  北極號航空母艦：船頭朝 -z，甲板在 y = 0，水線約 -19
# ======================================================================
def carrier():
    model('carrier')
    paint = lambda base: (lambda c: lambda p, n: [x * (1 + .16 * noise.noise(V((p.x * .25, p.y * .06, p.z * .25))) - .22 * smo(-13, -19, p.y)) for x in c])(lin(base))
    ZS = [-117, -112, -104, -90, -70, -45, 0, 60, 105, 114]
    TOPW = [2.5, 9, 16, 22, 25.5, 26, 26, 26, 25, 23]
    WL = [.3, 1.2, 4, 8.5, 13, 16, 17, 17, 15, 12]
    R = []
    for z, a, b in zip(ZS, TOPW, WL):
        rake = lambda y: (z + (y + 3) * -.45 * smo(-85, -117, z))
        side = [(a, -2.6), (a * .98, -4.4), (b + (a - b) * .5, -8.5), (b + (a - b) * .16, -13), (b, -21)]
        R.append([V((x, y, rake(y))) for x, y in side] + [V((-x, y, rake(y))) for x, y in reversed(side)])
    v, f = loft(R)
    ob = add('hull', v, f, NAVY, 35, paint('#59606b'))
    fixnormals(ob)
    o = [(-2.5, -118), (-11, -113), (-20, -101), (-28, -80), (-28, 115), (28, 115), (28, -80), (20, -101), (11, -113), (2.5, -118)]
    v = [V((x, y, z)) for y in (0, -2.7) for x, z in o]
    f = [tuple(range(10)), tuple(reversed(range(10, 20)))] + [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)]
    ob = add('flight deck', v, f, NAVY, 0, paint('#454b55'))
    fixnormals(ob)
    # 舷側走道、支柱、欄杆、救生筏
    B, Rl, Rf = [], [], []
    for s in (-1, 1):
        for z in range(-74, 112, 14):
            B.append(box((3.0, .3, 11), (s * 29.2, -2.6, z)))
            B += [box((2.4, .25, .25), (s * 28.4, -3.6, z + k), (0, 0, s * .7)) for k in (-4, 4)]
            Rl += [tube([[s * 30.6, y, z - 5.4], [s * 30.6, y, z + 5.4]], 1, 4, .05) for y in (-1.5, -1.95)]
            Rl += [tube([[s * 30.6, -2.5, z + k], [s * 30.6, -1.45, z + k]], 1, 4, .05) for k in (-5, 0, 5)]
            Rf += [tube([[s * 28.9, -3.9, z + k - 1], [s * 28.9, -3.9, z + k + 1]], 1, 10, .6) for k in (-3, 0, 3)]
    v, f = many(*B)
    add('catwalks', v, f, NAVY, 30, paint('#3b414b'))
    v, f = many(*Rl)
    add('railings', v, f, STEEL, 60)
    v, f = many(*Rf)
    add('life rafts', v, f, WHITE, 60)
    # 升降機開口、錨、船側開口
    v, f = many(*[box((.8, 6.5, 22), (s * 24.4, -7.4, z)) for s, z in ((1, -30), (1, 62), (-1, 70))])
    add('hangar doors', v, f, RUBBER, 0)
    v, f = many(*[box((.5, .8, 1.2), (s * (24.3 - .0), -6.2, z)) for s in (-1, 1) for z in range(-62, 108, 9) if not (s > 0 and (-42 < z < -18 or 50 < z < 74)) and not (s < 0 and 58 < z < 82)])
    add('portholes', v, f, WINLIT, 0)
    A = []
    for s in (-1, 1):
        c = V((s * 15.8, -7.5, -106))
        A += [tube([[c.x, c.y, c.z], [c.x + s * .3, c.y - 3.2, c.z + .4]], 1, 8, .22), tube([[c.x + s * .2, c.y - 2.2, c.z - 1.3, .1], [c.x + s * .4, c.y - 3.5, c.z - .7, .3], [c.x + s * .4, c.y - 3.7, c.z + .4, .34], [c.x + s * .4, c.y - 3.4, c.z + 1.4, .3], [c.x + s * .2, c.y - 2.0, c.z + 2.0, .1]], 10, 8)]
    v, f = many(*A)
    add('anchors', v, f, RUBBER, 60)
    # 艦島
    I = [box((9, 9, 30), (22, 4.5, 18), bev=.25), box((8.4, 3.2, 26), (22, 10.5, 17.4), bev=.25), box((10.4, 3.4, 20), (21.8, 13.8, 15), bev=.35), box((8.8, 2.6, 15), (22, 16.8, 15), bev=.3), box((5, 2.0, 9), (22.4, 19, 16), bev=.25), box((3.6, 6, 4.4), (23.4, 21, 25.5), bev=.5)]
    v, f = many(*I)
    add('island', v, f, NAVY, 30, paint('#767d88'))
    Wn = [box((.12, 1.1, 1.35), (16.56, 14.2, z)) for z in [6.2 + i * 1.75 for i in range(11)]] + [box((1.35, 1.1, .12), (x, 14.2, 4.96)) for x in (17.6, 19.3, 21, 22.7, 24.4, 26)]
    Wn += [box((.12, .9, 1.1), (17.56, 17.1, z)) for z in (9, 10.6, 12.2, 13.8, 15.4, 17, 18.6, 20.2)] + [box((1.1, .9, .12), (x, 17.1, 7.46)) for x in (18.8, 20.3, 21.8, 23.3, 24.8)]
    Wn += [box((.12, .7, .7), (17.46, y, z)) for y in (3.2, 7.2) for z in (6, 12, 24, 30)]
    v, f = many(*Wn)
    add('bridge windows', v, f, WINLIT, 0)
    E = [box((.4, .25, 21), (16.5, 15.75, 15)), box((.4, .25, 21), (16.5, 12.0, 15)), box((2.2, .2, 31), (16.8, 9.1, 18)), box((1.8, .2, 22), (16.2, 12.0, 15.2)), box((11, .2, 1.6), (21.8, 12.0, 4.4))]
    v, f = many(*E, *[box((.16, 2.4, 1.1), (17.44, 1.3, z), bev=.04) for z in (8, 20, 28)])
    add('ledges', v, f, NAVY, 30, paint('#525964'))
    rl = []
    for x, y, z0, z1 in ((15.75, 9.2, 3, 33), (15.35, 12.1, 4.5, 26)):
        rl += [tube([[x, y + h, z0], [x, y + h, z1]], 1, 4, .05) for h in (.55, 1.1)] + [tube([[x, y, z], [x, y + 1.1, z]], 1, 4, .05) for z in range(int(z0), int(z1) + 1, 3)]
    # 桅杆與天線
    rl += [tube([[22 + dx, 19.5, 17 + dz, .3], [22, 34, 18, .16]], 1, 7) for dx, dz in ((-1.4, -1.4), (1.4, -1.4), (0, 1.8))]
    rl += [tube([[22 - L, y, 18], [22 + L, y, 18]], 1, 6, .13) for y, L in ((24, 3.2), (27.5, 4.6), (31, 2.8))] + [tube([[22, 33, 18], [22, 40, 18]], 1, 6, .09)]
    rl += [tube([[x, y, 18], [x, y + 2.2, 18]], 1, 5, .05) for y, x in ((27.5, 17.6), (27.5, 26.4), (31, 19.4), (31, 24.6), (24, 19), (24, 25))]
    v, f = many(*rl)
    add('masts and rails', v, f, STEEL, 60)
    Rd = [box((8.2, 3.0, .35), (22, 22.4, 11.6), (.18, .45, 0), .12)] + [box((8.0, .12, .5), (22, 21.3 + k * .55, 11.45), (.18, .45, 0)) for k in range(5)]
    Rd += [ball((18.8, 19.4, 21.6), 1.5, 16, 10), ball((26, 19.0, 9.5), 1.1, 14, 9), lathe([(.25, 0), (1.6, .7), (1.9, 1.1), (1.7, 1.05), (.2, .3)], (19.4, 24.3, 18), 16, (1.2, .4, 0))]
    v, f = many(*Rd)
    add('radars', v, f, WHITE, 40)
    v, f = many(tube([[23.4, 23.6, 25.5, 1.5], [23.6, 26, 26.2, 1.35]], 2, 14))
    add('funnel cap', v, f, RUBBER, 50)
    # 聖誕布置：艦島燈串、桅頂星星、花圈
    P = []
    for a, b in (((22, 39.5, 18), (16.2, 15.8, 4.6)), ((22, 39.5, 18), (16.2, 15.8, 25.5)), ((22, 39.5, 18), (26.5, 15.8, 4.6)), ((22, 39.5, 18), (22, 1, 60))):
        A_, B_ = V(a), V(b)
        for i in range(1, 15):
            t = i / 15
            P.append(A_.lerp(B_, t) + V((0, -sin(pi * t) * 2.4, 0)))
    P += [V((16.3, 15.55 - .3 * (i % 2), 4.8 + i * 1.07)) for i in range(20)]
    bulbs('string lights', P, .26)
    s = [V((22, 41.2, 18 + q * .5)) for q in (1, -1)] + [V((22 + sin(tau * k / 10) * (2.0 if k % 2 == 0 else .85), 41.2 + cos(tau * k / 10) * (2.0 if k % 2 == 0 else .85), 18)) for k in range(10)]
    fixnormals(add('mast star', s, [(0, 2 + (k + 1) % 10, 2 + k) for k in range(10)] + [(1, 2 + k, 2 + (k + 1) % 10) for k in range(10)], GLOWW, 0))
    v, f = furring((17.35, 5.4, 26.8), 1.5, .5, 30, 8, (0, 0, pi / 2), .8, freq=8)
    add('wreath', v, f, LEAF, 0)
    v, f = many(ball((17.0, 3.9, 26.8), .4, 8, 6), *[tube([[17.0, 3.9, 26.8, .15], [17, 4.4, 26.8 + q * .8, .35], [17, 3.9, 26.8 + q * 1.4, .35], [17, 3.6, 26.8 + q * .7, .25], [17, 3.9, 26.8, .15]], 8, 6, flat=(1, .3), up=(0, 1, 0)) for q in (-1, 1)])
    add('wreath bow', v, f, REDG, 60)
    # 甲板邊燈與艦島旁的拖車、禮物貨櫃
    v, f = many(*[ball((s * 27.6, .1, z), .16, 5, 3) for s in (-1, 1) for z in range(-78, 114, 8)])
    add('deck lights', v, f, GLOWW, 180)
    T = [box((2.2, 1.0, 4), (22, .95, 42), bev=.15), box((2.0, .9, 1.2), (22, 1.8, 43), bev=.15)]
    v, f = many(*T)
    add('tow tractor', v, f, mat('tractor yellow', '#e0b020', .5), 30)
    v, f = many(*[lathe([(.5, 0), (.55, .05), (.55, .35), (.5, .4)], (22 + s * 1.05 + (0 if s > 0 else -.4) + 0, .55, 42 + z), 12, (0, 0, -pi / 2)) for s in (-1, 1) for z in (-1.2, 1.3)])
    add('tyres', v, f, RUBBER, 40)
    for m, q in ((REDG, ((20, 1.2, 50), (24, 1.2, 53.5), (22, 3.4, 51.5))), (TEAL, ((23.6, 1.2, 49.6), (19.6, 1.2, 54)))):
        v, f = many(*[box((2.6, 2.3, 2.6), c, (0, c[0], 0), .1) for c in q])
        add('gift crates', v, f, m, 30)
        v, f = many(*[box((2.66, 2.36, .5), c, (0, c[0], 0)) for c in q], *[box((.5, 2.36, 2.66), c, (0, c[0], 0)) for c in q])
        add('crate ribbon', v, f, CREAM, 0)


def bulbs(name, pts, r):
    for k, m in enumerate((GLOWR, GLOWW, GLOWG, GLOWB)):
        q = pts[k::4]
        if q:
            v, f = many(*[ball(p, (r, r * 1.3, r), 5, 3) for p in q])
            add(f'{name} {k + 1}', v, f, m, 180)


for fn in (eyes, hands, mia, dad, elf, santa, room, windowwall, props, carrier):
    fn()
tree('fir_snow', True)
tree('fir_room', False)
save('film.blend')
