"""用 Blender 建出遊戲的主要模型，存成 assets/models/strike.blend。

blender -b --factory-startup -P tools/make_models.py
接著執行 tools/export_models.py 轉成遊戲用的 assets/models/models.json。

會覆蓋 strike.blend：如果已經在 Blender 裡手動改過，就不要再跑這支，只跑匯出。
程式裡一律用遊戲座標（公尺，+x 右、+y 上、-z 前），建網格時才轉成 Blender 的 Z 朝上（前方是 +Y）。
每個 collection 是一個模型，原點就是遊戲裡的原點。
"""
import bpy, bmesh, math, pathlib, random
from math import sin, cos, pi, tau
from mathutils import Vector as V, Matrix, Euler, noise

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/models"
OUT.mkdir(parents=True, exist_ok=True)
random.seed(24)

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
col = None  # 目前的 collection


def model(name):
    global col
    col = bpy.data.collections.new(name)
    SC.collection.children.link(col)


# ---------- 材質：匯出時只讀顏色、粗糙度、金屬度、自發光 ----------
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


MATS = {}


def mat(name, hexc, rough=.75, metal=0., glow=0., tint=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    rgb = lin(hexc)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Base Color'].default_value = (*rgb, 1)
    if glow:
        b.inputs['Emission Color'].default_value = (*rgb, 1)
        b.inputs['Emission Strength'].default_value = glow
    m.diffuse_color = (*rgb, 1)
    m['rgb'], m['rough'], m['metal'], m['glow'], m['tint'] = rgb, rough, metal, glow, tint
    MATS[name] = m
    return name


def shaded(name, rough=.8):  # 顏色來自頂點色 Col
    mat(name, '#ffffff', rough)
    nt = MATS[name].node_tree
    a = nt.nodes.new('ShaderNodeVertexColor')
    a.layer_name = 'Col'
    nt.links.new(a.outputs['Color'], next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return name


LACQ = mat('lacquer red', '#c4121f', .22)
DEEP = mat('interior red', '#5e0f19', .7)
GOLD = mat('gold', '#f0b23a', .26, 1)
VELVET = mat('velvet', '#8f1422', .85)
COAT = mat('coat red', '#c8182a', .8)
FUR = mat('fur white', '#f6f4ee', .95)
SKIN = mat('skin', '#efb591', .55)
ROSY = mat('rosy', '#e08a74', .55)
BLACK = mat('black leather', '#17161a', .35)
EYE = mat('eye', '#0b0908', .08)
MITT = mat('mitten', '#256b43', .9)
SACK = mat('sack', '#8a5f3a', .95)
ROPE = mat('rope', '#d2b27a', .9)
HIDE = shaded('hide')
HORN = shaded('horn', .55)
HOOF = mat('hoof', '#2c1c14', .4)
STRAP = mat('strap', '#a5121f', .5)
WOOD = mat('wood', '#7a4a2c', .85)
WOODD = mat('wood dark', '#553220', .85)
WOODL = mat('wood end', '#c79a63', .85)
SNOWM = mat('snow', '#eff5ff', .8)
ICE = mat('ice', '#cfe6fb', .12)
STONE = shaded('stone', .95)
ROOF = mat('roof red', '#9d2329', .8)
GREEN = mat('paint green', '#24684a', .5)
LEAF = mat('leaf', '#1f6b3d', .8)
CREAM = mat('ribbon cream', '#fff0bd', .4)
WHITE = mat('white gloss', '#f7f7f5', .3)
REDG = mat('red gloss', '#d01c28', .3)
BLUE = mat('gift blue', '#2f62c4', .45)
TEAL = mat('gift green', '#23805d', .45)
PAPER = mat('paper', '#ffffff', .42, tint=1)
BEAR = mat('bear', '#a56b3a', .95)
STEEL = mat('steel', '#4a5468', .4, .7)
COAL = mat('coal', '#14161c', .6)
CARROT = mat('carrot', '#f0701c', .6)
PLASTER = mat('plaster', '#f6eddc', .9)
GLOWW = mat('lamp warm', '#ffc45a', .4, 0, 1)
GLOWR = mat('lamp red', '#ff3a2e', .4, 0, 1)
GLOWG = mat('lamp green', '#46e07a', .4, 0, 1)
GLOWB = mat('lamp blue', '#5aa8ff', .4, 0, 1)


# ---------- 幾何工具 ----------
def add(name, verts, faces, m, smooth=38, color=None, fm=None):
    """verts 用遊戲座標；m 可以是一個材質或清單（fm 是每個面的材質編號）；color(p, n) 回傳線性 rgb"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in verts], [], [tuple(f) for f in faces])
    bm = bmesh.new()
    bm.from_mesh(me)
    if fm is None:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for k in ([m] if isinstance(m, str) else m):
        me.materials.append(MATS[k])
    if fm:
        me.polygons.foreach_set('material_index', fm)
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    finish(ob, smooth, color)
    return ob


def finish(ob, smooth, color):
    me = ob.data
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(smooth))
    ob['smooth'] = smooth or 0
    if color:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(me.vertices):
            n = v.normal
            a.data[i].color = (*color(V((v.co.x, v.co.z, -v.co.y)), V((n.x, n.z, -n.y))), 1)


def mixc(a, b, t):
    t = max(0, min(1, t))
    return [x + (y - x) * t for x, y in zip(a, b)]


def smo(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def curve(pts, n):
    """Catmull-Rom，等參數取 n+1 點；點可以帶額外數值（例如半徑）"""
    P = [list(p) for p in pts]
    P = [[2 * a - b for a, b in zip(P[0], P[1])]] + P + [[2 * a - b for a, b in zip(P[-1], P[-2])]]
    out, k = [], len(pts) - 1
    for i in range(n + 1):
        u = i / n * k
        j = min(int(u), k - 1)
        t = u - j
        a, b, c, d = P[j:j + 4]
        out.append([.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3)
                    for p, q, r, s in zip(a, b, c, d)])
    return out


def loft(rings, cap=True):
    n = len(rings[0])
    v = [p for r in rings for p in r]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
         for i in range(len(rings) - 1) for j in range(n)]
    if cap:
        f.append(tuple(reversed(range(n))))
        f.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return v, f


def tube(pts, n=16, sides=8, r=None, flat=(1, 1), closed=False, up=None):
    """pts 是 [x,y,z] 或 [x,y,z,r]，沿路徑掃出管子；flat 是截面兩軸的比例"""
    C = curve(pts, n) if n else [list(p) for p in pts]
    if closed:
        C = C[:-1] if (V(C[0][:3]) - V(C[-1][:3])).length < 1e-4 else C
    P = [V(c[:3]) for c in C]
    m = len(P)
    T = [(P[(i + 1) % m] - P[i - 1] if closed else P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized() for i in range(m)]
    u = V(up) if up else (V((0, 1, 0)) if abs(T[0].y) < .9 else V((1, 0, 0)))
    N = (u - T[0] * u.dot(T[0])).normalized()
    rings = []
    for i in range(m):
        if up:
            N = u - T[i] * u.dot(T[i])
        else:
            N = N - T[i] * N.dot(T[i])
        N.normalize()
        B = T[i].cross(N)
        rr = r if r is not None else max(C[i][3], .002)
        rings.append([P[i] + (N * cos(a) * flat[0] + B * sin(a) * flat[1]) * rr for a in (tau * (k + .5) / sides for k in range(sides))])
    v, f = loft(rings, not closed)
    if closed:
        k = (m - 1) * sides
        f += [(k + j, k + (j + 1) % sides, (j + 1) % sides, j) for j in range(sides)]
    return v, f


def ball(c, r, seg=16, rows=10, rot=(0, 0, 0), lump=0, freq=8):
    r = (r, r, r) if not hasattr(r, '__len__') else r
    R = Euler(rot).to_matrix()
    v = [None]
    v = [R @ V((0, r[1], 0)) + V(c)]
    for i in range(1, rows):
        a = pi * i / rows
        for j in range(seg):
            b = -tau * j / seg
            d = V((sin(a) * cos(b), cos(a), sin(a) * sin(b)))
            k = 1 + (lump * noise.noise(d * freq + V(c) * 3) if lump else 0)
            v.append(R @ V((d.x * r[0] * k, d.y * r[1] * k, d.z * r[2] * k)) + V(c))
    v.append(R @ V((0, -r[1], 0)) + V(c))
    f = [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
    for i in range(rows - 2):
        o = 1 + i * seg
        f += [(o + j, o + seg + j, o + seg + (j + 1) % seg, o + (j + 1) % seg) for j in range(seg)]
    o, e = 1 + (rows - 2) * seg, len(v) - 1
    f += [(o + j, e, o + (j + 1) % seg) for j in range(seg)]
    return v, f


def box(size, c=(0, 0, 0), rot=(0, 0, 0), bev=0, seg=1):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for q in bm.verts:
        q.co = V((q.co.x * size[0], q.co.y * size[1], q.co.z * size[2]))
    if bev:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, profile=.5, affect='EDGES')
    R = Euler(rot).to_matrix()
    v = [R @ q.co + V(c) for q in bm.verts]
    f = [[q.index for q in p.verts] for p in bm.faces]
    bm.free()
    return v, f


def lathe(prof, c=(0, 0, 0), n=16, rot=(0, 0, 0)):
    """prof 是 (半徑, 高度)，由下往上"""
    R = Euler(rot).to_matrix()
    return loft([[R @ V((max(r, 1e-4) * cos(a), y, -max(r, 1e-4) * sin(a))) + V(c) for a in (tau * k / n for k in range(n))] for r, y in prof])


def furring(c, R, r, n=30, sides=8, rot=(0, 0, 0), lump=.22, sq=(1, 1), freq=5):
    """一圈蓬鬆的毛邊"""
    M = Euler(rot).to_matrix()
    v = []
    for i in range(n):
        a = tau * i / n
        for j in range(sides):
            b = tau * j / sides
            k = r * (1 + lump * noise.noise(V((cos(a) * freq, b * 1.2, sin(a) * freq)) + V(c)) * 1.6)
            v.append(M @ V(((R * sq[0] + k * cos(b)) * cos(a), k * sin(b), (R * sq[1] + k * cos(b)) * sin(a))) + V(c))
    f = [(i * sides + j, i * sides + (j + 1) % sides, ((i + 1) % n) * sides + (j + 1) % sides, ((i + 1) % n) * sides + j) for i in range(n) for j in range(sides)]
    return v, f


def many(*parts):
    v, f = [], []
    for a, b in parts:
        o = len(v)
        v += a
        f += [tuple(i + o for i in q) for q in b]
    return v, f


def mirror(p):
    v, f = p
    return [V((-q[0], q[1], q[2])) for q in v], [tuple(reversed(g)) for g in f]


def both(p):
    return many(p, mirror(p))


def grid(fn, nu, nv, flip=False):
    v = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]
    w = nv + 1
    f = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1) for i in range(nu) for j in range(nv)]
    return v, [tuple(reversed(q)) for q in f] if flip else f


def fused(name, parts, m, voxel, tris, smooth_it=6, color=None):
    """把幾個形體融成一張連續的皮：體素重建、平滑、再減面"""
    v, f = many(*parts)
    ob = add(name, v, f, m, 0)
    for t, kw in (('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=smooth_it))):
        md = ob.modifiers.new(t, t)
        for k, x in kw.items():
            setattr(md, k, x)
    dg = bpy.context.evaluated_depsgraph_get()
    n = sum(len(p.vertices) - 2 for p in ob.evaluated_get(dg).data.polygons)
    ob.modifiers.new('DEC', 'DECIMATE').ratio = min(1, tris / n)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(old)
    me.name = name
    finish(ob, 180, color)
    return ob


# ======================================================================
#  馴鹿
# ======================================================================
SPINE = [(.93, 1.70, .09, .10), (.84, 1.67, .24, .26), (.6, 1.62, .34, .36), (.25, 1.57, .32, .33), (-.15, 1.54, .33, .36),
         (-.5, 1.57, .33, .42), (-.78, 1.68, .25, .37), (-.94, 1.8, .13, .2)]


def spine(z):  # 內插身體截面：高度、半寬、半高
    for a, b in zip(SPINE, SPINE[1:]):
        if a[0] >= z >= b[0]:
            t = (a[0] - z) / (a[0] - b[0])
            return [p + (q - p) * t for p, q in zip(a[1:], b[1:])]
    return SPINE[0][1:] if z > 0 else SPINE[-1][1:]


def around(z, a, off):  # 身體表面上的點，a 從背部起算
    y, w, h = spine(z)
    return V((sin(a) * (w + off), y + cos(a) * (h + off), z))


def deer():
    model('deer')
    body = loft([[V((sin(a) * w, y + cos(a) * h, z)) for a in (-tau * k / 16 for k in range(16))] for z, y, w, h in curve(SPINE, 16)])
    neck = tube([[0, 1.66, -.5, .33], [0, 1.95, -.8, .245], [0, 2.25, -1.0, .175], [0, 2.52, -1.1, .15]], 10, 14, flat=(1.05, .92))
    head = tube([[0, 2.6, -.98, .1], [0, 2.59, -1.08, .175], [0, 2.55, -1.22, .19], [0, 2.48, -1.38, .135], [0, 2.43, -1.52, .11], [0, 2.41, -1.62, .085]], 14, 14, flat=(1, .95))
    P = [body, neck, head]
    for x in (-1, 1):
        P += [ball((x * .2, 1.42, .56), (.17, .4, .27)), ball((x * .2, 1.4, -.56), (.15, .36, .2)), ball((x * .13, 2.62, -1.2), (.06, .05, .09))]
    brown, dark, cream, muzz = lin('#9c6236'), lin('#6b3f22'), lin('#ead9bd'), lin('#5a3622')

    def fur(p, n):
        c = mixc(brown, dark, smo(.55, .98, n.y) * .75 * smo(-.75, -.4, p.z))             # 背部較深
        c = mixc(c, cream, smo(-.35, -.85, n.y) * smo(-1., -.7, p.z) * .85)               # 腹部
        c = mixc(c, cream, smo(-.25, -.8, n.z) * smo(1.35, 1.6, p.y) * smo(2.42, 2.2, p.y) * .95)  # 胸前的毛
        c = mixc(c, cream, smo(.8, .93, p.z) * .9)                                        # 尾巴周圍
        c = mixc(c, muzz, smo(-1.38, -1.55, p.z) * .8)                                    # 口鼻
        c = mixc(c, cream, smo(-1.1, -1.25, p.z) * smo(2.44, 2.36, p.y) * .7)             # 下巴
        k = 1 + noise.noise(p * 9) * .14
        return [x * k for x in c]
    fused('deer body', P, HIDE, .04, 1900, 7, fur)
    ear = []
    for i in range(7):
        t = i / 6
        w = .085 * sin(pi * min(1, t * .85 + .12)) ** .8
        c = V((.13 + .3 * t, 2.66 + .1 * t - .05 * t * t, -1.03 + .03 * t))
        ear.append([c + V((.0, .03 * cos(a) - .02 * (sin(a) ** 2 < .3), 0)) + V((-.25, .9, 0)) * w * sin(a) + V((0, 0, .3)) * w * cos(a) * .7 for a in (tau * k / 8 for k in range(8))])
    v, f = both(loft(ear))
    add('ears', v, f, HIDE, 60, lambda p, n: mixc(brown, cream, smo(.1, -.6, n.z) * .7))
    ha, hb = lin('#8b6a45'), lin('#f0dfbd')
    a = [tube([[.09, 2.68, -1.08, .05], [.24, 2.92, -.98, .045], [.42, 3.2, -.98, .04], [.47, 3.5, -1.08, .032], [.36, 3.8, -1.24, .012]], 14, 7),
         tube([[.24, 2.9, -.99, .038], [.3, 3.0, -1.16, .032], [.3, 3.16, -1.36, .01]], 6, 6),
         tube([[.42, 3.2, -.98, .034], [.56, 3.32, -1.12, .028], [.6, 3.52, -1.24, .01]], 6, 6),
         tube([[.47, 3.42, -1.05, .032], [.64, 3.54, -.96, .026], [.72, 3.76, -.94, .01]], 6, 6)]
    v, f = both(many(*a))
    add('antlers', v, f, HORN, 70, lambda p, n: [x * (1 + noise.noise(p * 14) * .15) for x in mixc(ha, hb, smo(2.7, 3.35, p.y))])
    v, f = both(many(ball((.155, 2.585, -1.26), (.042, .048, .048), 10, 7)))
    add('eyes', v, f, EYE)
    v, f = both(ball((.196, 2.605, -1.277), .012, 6, 4))
    add('eye glint', v, f, FUR)
    v, f = ball((0, 2.44, -1.625), (.075, .055, .05), 12, 8)
    add('nose', v, f, EYE)
    v, f = ball((0, 1.86, .93), (.1, .19, .1), 10, 8, (-.45, 0, 0), .3)
    add('tail', v, f, FUR)
    # 挽具：背毯、腹帶、頸圈、鈴鐺、籠頭
    B = 1.15

    def blanket(off):
        return lambda u, w: around(.32 - w * .72, (u - .5) * 2 * B, off + .012 * sin(u * 26) * smo(.3, .5, abs(u - .5)))
    top, fa = grid(blanket(.045), 18, 6)
    bot, fb = grid(blanket(.012), 18, 6, True)
    v, f = many((top, fa), (bot, fb))
    add('blanket', v, f, COAT)
    e = [around(.32 - w * .72, (u - .5) * 2 * B, .045) for u, w in [(i / 14, 0) for i in range(15)] + [(1, j / 5) for j in range(1, 6)] + [(1 - i / 14, 1) for i in range(1, 15)] + [(0, 1 - j / 5) for j in range(1, 5)]]
    v, f = tube([list(p) for p in e], 0, 6, .026, closed=True)
    add('blanket trim', v, f, GOLD, 76)
    v, f = tube([list(around(-.04, tau * k / 24, .035)) for k in range(24)], 0, 6, .05, (.45, 1), True)
    add('girth', v, f, STRAP, 76)
    c, ax = V((0, 1.9, -.76)), V((0, .72, -.69)).normalized()
    s = ax.cross(V((1, 0, 0))).normalized()
    ring = lambda a, k, c=c: c + V((1, 0, 0)) * sin(a) * .27 * k + s * cos(a) * .295 * k
    v, f = tube([list(ring(tau * k / 26, 1)) for k in range(26)], 0, 8, .062, closed=True)
    add('collar', v, f, STRAP, 76)
    v, f = many(*[ball(ring(a, 1.2) + V((0, 0, -.03)), .052, 8, 6) for a in ([(pi if s.z > 0 else 0) + d for d in (0, .5, -.5, 1., -1.)] if s.z < 0 else [(0 if s.z < 0 else pi) + d for d in (0, .5, -.5, 1., -1.)])])
    add('bells', v, f, GOLD, 76)
    hax = [V((sin(a) * .122, 2.455 + cos(a) * .118, -1.44 + cos(a) * .035)) for a in (tau * k / 18 for k in range(18))]
    v, f = tube([list(p) for p in hax], 0, 6, .02, (.6, 1), True)
    add('noseband', v, f, STRAP, 76)

    leg_c = lambda y0, y1: lambda p, n: mixc(brown, muzz, smo(y0, y1, p.y))
    model('leg')   # 大腿，原點在髖部
    v, f = tube([[0, .1, .0, .07], [0, 0, .0, .125], [0, -.2, .01, .115], [0, -.38, .0, .078], [0, -.5, -.005, .074], [0, -.56, -.005, .04]], 10, 10)
    add('thigh', v, f, HIDE, 180, leg_c(-.1, -.7))
    model('shin')  # 小腿，原點在膝蓋
    v, f = tube([[0, .06, 0, .04], [0, .0, 0, .073], [0, -.12, .0, .058], [0, -.3, .0, .046], [0, -.4, -.005, .06], [0, -.45, -.015, .062]], 10, 10)
    add('cannon', v, f, HIDE, 180, leg_c(.15, -.4))
    v, f = both(lathe([(.045, 0), (.052, .02), (.04, .1), (.03, .13)], (.024, -.56, -.035), 10, (-.18, 0, 0)))
    add('hoof', v, f, HOOF)
    v, f = furring((0, -.425, -.012), .05, .02, 12, 5)
    add('fetlock', v, f, FUR, 180)


# ======================================================================
#  聖誕老人（坐在雪橇上）
# ======================================================================
def santa():
    model('santa')
    T = curve([(1.7, .46, .42, .36), (1.86, .56, .52, .34), (2.12, .6, .585, .29), (2.4, .56, .5, .31), (2.64, .47, .37, .35), (2.84, .3, .25, .33), (2.96, .14, .14, .3)], 14)
    at = lambda y: next(([p + (q - p) * (y - a[0]) / (b[0] - a[0]) for p, q in zip(a, b)] for a, b in zip(T, T[1:]) if a[0] <= y <= b[0]), T[-1])
    el = lambda y, a, off=0: V((sin(a) * (at(y)[1] + off), y, at(y)[3] - cos(a) * (at(y)[2] + off)))  # a=0 在正前方
    v, f = loft([[V((sin(a) * rx * (1 + .02 * sin(a * 7 + y * 5)), y, cz + cos(a) * rz)) for a in (tau * k / 26 for k in range(26))] for y, rx, rz, cz in T])
    add('coat', v, f, COAT, 180)
    v, f = furring((0, 1.83, .345), .55, .1, 34, 8, sq=(1, .95))
    add('coat hem', v, f, FUR, 180)
    v, f = tube([[*el(y, 0, .01), .085] for y in (1.86, 2.0, 2.15, 2.3, 2.45, 2.6, 2.75, 2.86)], 18, 8, flat=(.55, 1), up=(0, 0, -1))
    v = [p * (1 + .012 * noise.noise(p * 14)) for p in v]
    add('coat placket', v, f, FUR, 180)
    v, f = tube([list(el(2.13, tau * k / 30, .02)) for k in range(30)], 0, 6, .075, (.95, .35), True, up=(0, 1, 0))
    add('belt', v, f, BLACK, 50)
    b = el(2.13, 0, .075)
    v, f = many(box((.27, .05, .05), b + V((0, .1, 0)), bev=.012), box((.27, .05, .05), b - V((0, .1, 0)), bev=.012), box((.05, .2, .05), b + V((.11, 0, 0)), bev=.012), box((.05, .2, .05), b - V((.11, 0, 0)), bev=.012), box((.12, .03, .05), b, bev=.008))
    add('buckle', v, f, GOLD)
    arm = tube([[.34, 2.7, .36, .14], [.47, 2.62, .31, .18], [.66, 2.4, .13, .172], [.62, 2.27, -.08, .155], [.535, 2.27, -.27, .14]], 14, 12)
    v, f = both(arm)
    add('sleeves', v, f, COAT, 180)
    v, f = both(furring((.52, 2.268, -.32), .125, .062, 18, 7, (pi / 2, 0, .25)))
    add('cuffs', v, f, FUR, 180)
    v, f = both(many(ball((.492, 2.265, -.49), (.1, .115, .15), 12, 9), ball((.4, 2.32, -.46), (.045, .05, .095), 8, 6, (0, -.5, 0)), tube([[.51, 2.268, -.33, .1], [.5, 2.267, -.42, .1]], 2, 10)))
    add('mittens', v, f, MITT, 60)
    leg = tube([[.2, 1.88, .3, .2], [.25, 1.93, .0, .195], [.27, 1.9, -.3, .175], [.27, 1.78, -.45, .16], [.27, 1.5, -.52, .14]], 14, 12)
    v, f = both(leg)
    add('trousers', v, f, COAT, 180)
    v, f = both(furring((.27, 1.42, -.53), .135, .055, 16, 6))
    add('boot fur', v, f, FUR, 180)
    v, f = both(many(tube([[.27, 1.42, -.53, .13], [.27, 1.15, -.55, .12], [.27, 1.0, -.56, .12]], 5, 10), ball((.27, .98, -.68), (.12, .11, .24), 12, 8)))
    add('boots', v, f, BLACK, 60)
    # 臉
    v, f = ball((0, 3.2, .26), (.285, .31, .285), 20, 14)
    add('head', v, f, SKIN, 180)
    v, f = both(ball((.14, 3.14, .035), (.085, .07, .06), 12, 8))
    add('cheeks', v, f, ROSY, 180)
    v, f = ball((0, 3.175, -.05), (.07, .062, .07), 12, 8)
    add('nose', v, f, ROSY, 180)
    v, f = both(ball((.103, 3.262, -.005), (.03, .037, .022), 10, 7))
    add('eyes', v, f, EYE)
    v, f = both(ball((.112, 3.278, -.026), .009, 6, 4))
    add('eye glint', v, f, FUR)
    v, f = both(many(tube([[.035, 3.315, -.03, .018], [.11, 3.345, -.02, .03], [.19, 3.315, .035, .012]], 7, 7)))
    add('brows', v, f, FUR, 180)
    P = [ball((0, 3.02, .1), (.27, .2, .2), 16, 10), ball((0, 2.86, .06), (.25, .24, .18), 16, 10), ball((0, 3.1, .42), (.27, .24, .18), 14, 9)]
    for i in range(11):  # 一綹一綹的鬍子
        a = (i - 5) / 5
        x, L = a * .27, .44 - .22 * abs(a) ** 1.5
        P.append(tube([[x, 3.06, .06 + .16 * abs(a) ** 2, .075], [x * 1.12, 2.95, -.06 + .17 * a * a, .085], [x * .98, 2.95 - L * .55, -.12 + .15 * a * a, .07], [x * .74 + .03 * sin(i * 2.4), 2.95 - L, -.1 + .13 * a * a, .016]], 10, 8))
    for x in (-1, 1):
        P.append(tube([[x * .265, 3.32, .2, .04], [x * .285, 3.16, .16, .07], [x * .25, 3.0, .1, .08]], 6, 8))
    fused('beard', P, FUR, .022, 1700, 2)
    v, f = both(tube([[.0, 3.115, -.075, .035], [.075, 3.09, -.1, .058], [.17, 3.06, -.07, .045], [.25, 3.085, -.01, .024], [.275, 3.13, .02, .006]], 12, 8))
    add('moustache', v, f, FUR, 180)
    v, f = tube([[0, 3.12, -.02, .03], [0, 3.05, -.085, .03]], 2, 8, flat=(.6, 1.3))
    add('lip', v, f, ROSY, 180)
    # 帽子
    v, f = tube([[0, 3.45, .295, .285], [0, 3.55, .32, .275], [0, 3.7, .38, .215], [.04, 3.84, .5, .155], [.12, 3.86, .65, .11], [.2, 3.76, .77, .075], [.235, 3.62, .82, .045]], 20, 18)
    v = [p + V((noise.noise(p * 5), noise.noise(p * 5 + V((9, 0, 0))), 0)) * .025 for p in v]
    add('hat', v, f, COAT, 180)
    v, f = furring((0, 3.46, .29), .285, .08, 34, 9, (-.14, 0, 0), .25)
    add('hat fur', v, f, FUR, 180)
    v, f = ball((.245, 3.54, .83), .115, 14, 10, lump=.25, freq=5)
    add('pompom', v, f, FUR, 180)


# ======================================================================
#  雪橇
# ======================================================================
TOP = curve([(1.86, 2.66), (1.62, 2.56), (1.22, 2.02), (.75, 1.68), (.15, 1.5), (-.5, 1.5), (-1.05, 1.66), (-1.55, 1.94), (-1.98, 2.12)], 60)


def hullpt(t, v, off=0, sx=1):
    """側板：t 由後到前，v 由下到上"""
    i = min(int(t * 60), 59)
    q = t * 60 - i
    zt, yt = [a + (b - a) * q for a, b in zip(TOP[i], TOP[i + 1])]
    zb, yb = 1.42 - 2.75 * t, .56 + .1 * (2 * t - 1) ** 4
    z = zb + (zt - zb) * v + sin(pi * v) * .2 * (smo(.25, 0, t) - smo(.75, 1, t))
    y = yb + (yt - yb) * v
    w = (.76 + .2 * smo(0, .7, v) + .03 * sin(pi * v)) * (1 - .13 * smo(-.4, -2, z)) + off
    return V((sx * w, y, z))


def spiral(c, r0, turns, n, sgn=1, start=0., x=0.):
    """x 平面上的螺旋，由外往內；start 是起始角（z、y 平面）"""
    out = []
    for i in range(n + 1):
        t = i / n
        a = start + sgn * tau * turns * t
        r = r0 * (1 - t) ** .85 + .012
        out.append([x, c[1] + sin(a) * r, c[0] + cos(a) * r])
    return out


def sleigh():
    model('sleigh')
    N, K = 26, 7
    parts = []
    s, fs = grid(lambda u, w: hullpt(u, w), N, K)
    parts += [(s, [tuple(reversed(q)) for q in fs]), ([V((-p.x, p.y, p.z)) for p in s], fs)]
    lerpx = lambda t, v, k: V((hullpt(t, v).x * (2 * k - 1), hullpt(t, v).y, hullpt(t, v).z))
    parts.append(grid(lambda u, w: lerpx(u, 0, w), N, 6, True))
    parts.append(grid(lambda u, w: lerpx(1, u, w), K, 6, True))
    parts.append(grid(lambda u, w: lerpx(0, u, w), K, 6))
    v, f = many(*parts)
    ob = add('body', v, f, [LACQ, DEEP], 50)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    far = max(bm.faces, key=lambda q: q.calc_center_median().y)
    if far.normal.y < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    md = ob.modifiers.new('thickness', 'SOLIDIFY')
    md.thickness, md.offset, md.material_offset = .07, -1, 1
    # 前擋與椅背頂端的捲軸
    fr, bk = hullpt(1, 1), hullpt(0, 1)
    v, f = many(tube([[-fr.x - .02, fr.y + .02, fr.z - .07], [fr.x + .02, fr.y + .02, fr.z - .07]], 1, 14, .13), tube([[-bk.x - .02, bk.y - .02, bk.z + .06], [bk.x + .02, bk.y - .02, bk.z + .06]], 1, 14, .11))
    add('scroll rolls', v, f, LACQ, 50)
    # 金邊、捲草紋
    g = [tube([list(hullpt(i / 34, 1, -.03) + V((0, .02, 0))) for i in range(35)], 0, 8, .05)]
    for c, r, st in ((V((fr.z - .07, fr.y + .02, 0)), .15, pi * .1), (V((bk.z + .06, bk.y - .02, 0)), .13, pi)):
        x = (fr.x if c.x < 0 else bk.x) + .03
        g.append(tube(spiral(c, r, 1.6, 26, 1 if c.x < 0 else -1, st, x), 0, 6, .026))
        g.append(ball((x + .01, c.y, c.x), .04, 8, 5))
    line = lambda pts, r, n=26: tube([list(hullpt(a, b, .026)) for a, b in curve(pts, n)], 0, 5, r)
    g += [line([(.02, .9), (.25, .87), (.5, .84), (.75, .87), (.98, .9)], .016, 34), line([(.03, .1), (.5, .1), (.97, .1)], .02, 30)]

    def scroll(cx, cy, r, sg, st, asp):  # (t,v) 平面的捲草
        return [(cx + cos(a) * k * r / asp, cy + sin(a) * k * r) for a, k in ((st + sg * tau * 1.35 * i / 9, 1 - .88 * i / 9) for i in range(10))]
    for m_ in (0, 1):
        q = (lambda P: [(1 - a, b) for a, b in P]) if m_ else (lambda P: P)
        g += [line(q([(.5, .3)] + [(.43, .24), (.36, .3)] + scroll(.27, .5, .22, -1, -.6, 2.7)), .021, 40),
              line(q([(.36, .3), (.27, .2)] + scroll(.16, .32, .11, -1, -.9, 2.7)), .016, 28),
              line(q([(.3, .74), (.2, .8)] + scroll(.11, .68, .11, 1, .9, 2.7)), .015, 28)]
    v, f = both(many(*g))
    add('gold trim', v, f, GOLD, 76)
    stars = []
    for sx in (1,):  # 側面中央的星星
        c = [hullpt(.5 + dx, .56 + dy, .01) for dx, dy in [(0, 0)]][0]
        P = [c + V((.05, 0, 0))]
        for k in range(10):
            a, r = pi / 2 + tau * k / 10, (.17 if k % 2 == 0 else .072)
            P.append(V((hullpt(.5, .56 + sin(a) * r).x + .008, c.y + sin(a) * r, c.z - cos(a) * r)))
        stars.append((P, [(0, 1 + (k + 1) % 10, 1 + k) for k in range(10)]))
    v, f = both(many(*stars))
    add('star', v, f, GOLD, 0)
    # 車尾板：飛行時鏡頭一直看著這面，所以加邊框、捲草和雪花徽章
    def tail(k, v):
        p = hullpt(0, v)
        return [p.x * k, p.y, p.z + .025]
    g = [tube([tail(a, b) for a, b in curve(P, n)], 0, 5, r) for P, n, r in (
        ([(-.88, .86), (-.9, .5), (-.86, .12)], 14, .02), ([(.88, .86), (.9, .5), (.86, .12)], 14, .02), ([(-.86, .12), (0, .09), (.86, .12)], 6, .02), ([(-.88, .86), (0, .8), (.88, .86)], 12, .02))]
    for q in (-1, 1):
        for cx, cy, r, d in ((.62, .6, .16, 1), (.6, .28, .12, -1)):
            g.append(tube([tail(q * (cx + cos(a) * k * r), cy + d * sin(a) * k * r) for a, k in ((pi + tau * 1.3 * i / 24, 1 - .85 * i / 24) for i in range(25))], 0, 5, .018))
    for k in range(6):  # 雪花
        u = V((sin(tau * k / 6), cos(tau * k / 6)))
        w = V((u.y, -u.x))
        at = lambda e: tail(e.x * .3 / .93, .46 + e.y * .3 / 1.95)
        g.append(tube([at(u * t) for t in (0, .5, 1)], 0, 5, .022))
        for t, l in ((.45, .28), (.72, .2)):
            for q in (-1, 1):
                g.append(tube([at(u * t), at(u * (t + l * .7) + w * q * l)], 0, 5, .016))
    v, f = many(*g)
    add('tail trim', v, f, GOLD, 76)
    # 滑軌與支架
    x = .98
    run = curve([(x, .075, 2.15), (x, .06, 1.2), (x, .06, 0), (x, .06, -1.2), (x, .13, -1.95), (x, .42, -2.55), (x, .9, -2.86), (x, 1.42, -2.84), (x, 1.72, -2.52)], 44)
    run += spiral((-2.47, 1.42), .28, 1.05, 20, 1, 1.75, x)[1:]
    v, f = both(tube(run, 0, 8, .062, (1.05, .62), up=(1, 0, 0)))
    add('runners', v, f, GOLD, 50)
    st = []
    for z in (-1.0, .1, 1.15):
        st += [tube([[x, .08, z + .2, .035], [.93, .3, z + .08, .04], [.8, .6, z, .05]], 7, 7), tube([[x, .08, z - .2, .035], [.93, .3, z - .08, .04], [.8, .6, z, .05]], 7, 7), ball((.93, .3, z), .062, 8, 6)]
    st.append(tube([[.98, 1.2, -2.93], [.85, 1.1, -2.3], [.72, 1.02, -1.62]], 8, 7, .035))
    v, f = both(many(*st))
    add('struts', v, f, GOLD, 76)
    v, f = many(*[tube([[-.95, .3, z], [.95, .3, z]], 1, 8, .035) for z in (-1.0, .1, 1.15)], tube([[-.98, 1.2, -2.93], [.98, 1.2, -2.93]], 1, 8, .04))
    add('cross bars', v, f, GOLD, 76)
    # 釘扣坐墊
    def tuft(u, w, nu, nw):
        a, b = u * nu, w * nw
        d = min(math.hypot((a - i - .5 * (j % 2)) / 1., b - j) for i in range(-1, nu + 2) for j in range(0, nw + 1))
        return .075 * smo(0, .75, d) * min(1, 9 * min(u, 1 - u, w, 1 - w)) ** .5
    v, f = grid(lambda u, w: V((-.78 + 1.56 * u, 1.68 + tuft(u, w, 5, 3), .95 - 1.0 * w)), 20, 12)
    v2, f2 = box((1.56, .22, 1.0), (0, 1.575, .45), bev=.03)
    v, f = many((v, f), (v2, f2))
    add('seat', v, f, VELVET, 180 and 60)
    bt = Matrix.Rotation(.16, 3, 'X')
    v, f = grid(lambda u, w: bt @ V((-.76 + 1.52 * u, w * 1.0 + .06 * sin(pi * u) * w, -tuft(u, w, 5, 4))) + V((0, 1.68, .9)), 20, 14, True)
    v2, f2 = box((1.54, 1.05, .12), bt @ V((0, .5, .07)) + V((0, 1.68, .9)), (.16, 0, 0), .03)
    v, f = many((v, f), (v2, f2))
    add('seat back', v, f, VELVET, 60)
    # 禮物袋
    S = curve([(1.3, .3, .1), (1.45, .5, .2), (1.85, .7, .28), (2.3, .74, .36), (2.62, .52, .34), (2.82, .27, .2), (2.9, .17, .14), (2.98, .2, .17), (3.12, .32, .27), (3.2, .34, .29)], 22)
    R_ = []
    for y, rx, rz in S:
        fold = .02 + .09 * smo(2.4, 2.9, y)
        R_.append([V((sin(a) * rx * (1 + fold * sin(a * 9 + y)), y + .04 * sin(a * 4) * smo(3, 3.2, y), 1.42 + cos(a) * rz * (1 + fold * sin(a * 9 + y)))) for a in (tau * k / 30 for k in range(30))])
    v, f = loft(R_)
    add('sack', v, f, SACK, 180)
    v, f = many(tube([[sin(a) * .185, 2.9 + .01 * sin(a * 3), 1.42 + cos(a) * .155] for a in (tau * k / 18 for k in range(18))], 0, 6, .035, closed=True), tube([[.05, 2.9, 1.24, .022], [.13, 2.74, 1.16, .022], [.1, 2.6, 1.1, .02]], 6, 5), tube([[-.04, 2.9, 1.25, .022], [-.1, 2.72, 1.14, .022], [-.16, 2.62, 1.1, .02]], 6, 5))
    add('sack rope', v, f, ROPE, 76)

    def present(c, s, m, rm, rot, n):
        M = Euler(rot).to_matrix()
        pl = lambda p: ([M @ q + V(c) for q in p[0]], p[1])
        v, f = pl(box((s, s, s), bev=s * .03))
        add(n, v, f, m)
        v, f = pl(many(box((s * 1.03, s * 1.03, s * .18)), box((s * .18, s * 1.03, s * 1.03)), *[tube([[0, s * .52, 0, s * .05], [x * s * .2, s * .74, 0, s * .1], [x * s * .36, s * .64, 0, s * .1], [x * s * .2, s * .53, 0, s * .07], [0, s * .52, 0, s * .04]], 10, 6, flat=(.35, 1), up=(0, 0, 1)) for x in (-1, 1)], ball((0, s * .56, 0), s * .08, 8, 6)))
        add(n + ' ribbon', v, f, rm)
    present((-.64, 2.62, 1.45), .5, TEAL, CREAM, (.2, .4, .12), 'gift green')
    present((.64, 2.58, 1.5), .46, BLUE, WHITE, (.1, .7, -.12), 'gift blue')
    present((-.36, 2.95, 1.72), .32, REDG, GOLD, (.3, .2, .3), 'gift red')
    # 拐杖糖
    P = curve([(.3, 2.6, 1.72), (.36, 3.1, 1.75), (.4, 3.45, 1.77), (.5, 3.62, 1.77), (.64, 3.58, 1.76), (.68, 3.42, 1.75)], 26)
    v, f = tube(P, 0, 9, .05)
    add('candy cane', v, f, [WHITE, REDG], 60, fm=[1 if ((i // 9) + (i % 9) / 4.5) % 4 < 2 else 0 for i in range(26 * 9)] + [0, 0])
    # 小熊
    c = V((.0, 3.18, 1.62))
    v, f = many(ball(c, (.17, .16, .15), 14, 10), ball(c + V((0, -.26, .0)), (.15, .18, .13), 12, 8), *[ball(c + V((x * .125, .13, .0)), (.06, .06, .035), 10, 6) for x in (-1, 1)], *[ball(c + V((x * .17, -.2, .06)), (.055, .11, .06), 8, 6, (0, 0, x * .7)) for x in (-1, 1)])
    add('bear', v, f, BEAR, 60)
    v, f = many(ball(c + V((0, -.03, .125)), (.075, .06, .06), 10, 7))
    add('bear muzzle', v, f, ROPE, 76)
    v, f = many(ball(c + V((0, -.01, .182)), (.026, .02, .016), 8, 5), *[ball(c + V((x * .065, .045, .13)), .019, 8, 5) for x in (-1, 1)])
    add('bear eyes', v, f, EYE, 60)
    # 車尾提燈
    b = hullpt(.03, .93, .1)
    la, lg = [], []
    la += [lathe([(.075, 0), (.08, .025), (.06, .035)], b + V((0, -.36, .1)), 8), lathe([(.085, 0), (.06, .05), (.02, .09)], b + V((0, -.13, .1)), 8), tube([list(b + V((-.08, 0, -.02))), list(b + V((0, .05, .05))), list(b + V((0, -.05, .1)))], 5, 5, .015)]
    la += [tube([list(b + V((sin(a) * .066, -.34, .1 + cos(a) * .066))), list(b + V((sin(a) * .066, -.12, .1 + cos(a) * .066)))], 1, 4, .01) for a in (.8, 2.4, 3.9, 5.5)]
    lg.append(lathe([(.045, 0), (.055, .08), (.045, .19)], b + V((0, -.33, .1)), 8))
    v, f = both(many(*la))
    add('lantern', v, f, GOLD)
    v, f = both(many(*lg))
    add('lantern glass', v, f, GLOWW, 60)
    # 側邊鈴鐺
    v, f = both(many(*[ball(hullpt(.16 + .68 * i / 8, .955, .045), .042, 8, 6) for i in range(9)]))
    add('bells', v, f, GOLD, 76)


# ======================================================================
#  投放的禮物、飛彈
# ======================================================================
def gift():
    model('gift')
    v, f = many(box((1.82, 1.5, 1.82), (0, -.2, 0), bev=.05, seg=2), box((1.94, .46, 1.94), (0, .72, 0), bev=.06, seg=2))
    add('paper', v, f, PAPER)
    s = .36
    P = []
    for r in (0, pi / 2):
        M = Matrix.Rotation(r, 3, 'Y')
        P.append(([M @ p for p in box((s, 1.55, 1.88), (0, -.2, 0), bev=.02)[0]], box((s, 1.55, 1.88), bev=.02)[1]))
        P.append(([M @ p for p in box((s, .52, 2.0), (0, .72, 0), bev=.03)[0]], box((s, .52, 2.0), bev=.03)[1]))
    for a, k in ((.35, 1), (.35 + pi, 1), (.35 + pi / 2, .78), (.35 - pi / 2, .78)):
        M = Matrix.Rotation(a, 3, 'Y')
        q = tube([[0, 1.02, 0, .06], [.34 * k, 1.42 * (.5 + .5 * k), 0, .17], [.72 * k, 1.5 * (.5 + .5 * k), 0, .2], [.86 * k, 1.24, 0, .19], [.45 * k, 1.05, 0, .13], [0, 1.02, 0, .06]], 24, 12, flat=(.16, 1), up=(0, 0, 1))
        P.append(([M @ p for p in q[0]], q[1]))
    # up=(0,0,1) 讓截面的寬邊沿著 z，也就是緞帶的寬度
    for a in (-.45, pi + .5):
        M = Matrix.Rotation(a, 3, 'Y')
        q = tube([[.05, 1.02, .1, .1], [.4, 1.12, .3, .14], [.75, 1.0, .5, .14], [1.0, 1.06, .66, .13]], 10, 10, flat=(.18, 1), up=(0, 1, 0))
        P.append(([M @ p for p in q[0]], q[1]))
    P.append(ball((0, 1.12, 0), (.17, .14, .17), 12, 8))
    v, f = many(*P)
    add('ribbon', v, f, CREAM, 80)


def rocket():
    model('rocket')
    n, m = 24, 26
    v = []
    for i in range(m + 1):
        z = -2.1 + 5.0 * i / m
        r = .55 if z < 2.2 else .55 - .14 * smo(2.2, 2.9, z)
        for j in range(n):
            a = tau * j / n + z * 1.15
            v.append(V((cos(a) * r, sin(a) * r, z)))
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)]
    add('candy body', v, f, [REDG, WHITE], 60, fm=[(j // 4) % 2 for i in range(m) for j in range(n)])
    R = (-pi / 2, 0, 0)
    v, f = lathe([(.55, 0), (.6, .02), (.6, .22), (.55, .26), (.52, .5), (.42, .95), (.26, 1.4), (.12, 1.68), (.03, 1.8)], (0, 0, -2.0), 20, R)
    add('nose cone', v, f, GOLD, 50)
    v, f = many(lathe([(.58, 0), (.6, .03), (.6, .19), (.58, .22)], (0, 0, 1.2), 20, R), lathe([(.5, 0), (.52, .05), (.4, .3), (.36, .3)], (0, 0, 3.2), 16, R))
    add('bands', v, f, STEEL, 50)
    v, f = lathe([(.4, 0), (.4, .02)], (0, 0, 3.22), 14, R)
    add('exhaust', v, f, GLOWR, 0)
    fins = []
    for k in range(4):
        o = [(.45, 1.45), (1.05, 2.1), (1.5, 2.75), (1.5, 3.25), (1.1, 3.05), (.42, 2.95)]
        M = Matrix.Rotation(tau * k / 4, 3, 'Z')
        q = [M @ V((r, s * .05 * (1.2 - r * .5), z)) for s in (1, -1) for r, z in o]
        fins.append((q, [tuple(reversed(range(6))), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]))
    v, f = many(*fins)
    ob = add('fins', v, f, GREEN, 30)
    fixnormals(ob)
    small = []
    for k in range(4):
        M = Matrix.Rotation(tau * k / 4 + pi / 4, 3, 'Z')
        o = [(.5, -1.5), (.95, -1.0), (.95, -.8), (.5, -.75)]
        q = [M @ V((r, s * .03, z)) for s in (1, -1) for r, z in o]
        small.append((q, [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]))
    v, f = many(*small)
    fixnormals(add('canards', v, f, GOLD, 30))


def fixnormals(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if ob['smooth']:
        ob.data.set_sharp_from_angle(angle=math.radians(ob['smooth']))


# ======================================================================
#  雪人（防空陣地）
# ======================================================================
def snowman():
    model('snowman')
    v, f = many(ball((0, 3.4, 0), (4.6, 4.1, 4.5), 18, 11, lump=.05, freq=2.2), ball((0, 9, 0), (3.35, 3.05, 3.25), 18, 10, lump=.05, freq=2.2), ball((0, 13.1, 0), (2.35, 2.25, 2.3), 16, 10, lump=.04, freq=2.4), furring((0, .2, 0), 4.6, 1.0, 16, 5, lump=.3))
    add('snow', v, f, SNOWM, 180)
    v, f = tube([[0, 12.95, 1.9, .5], [.03, 12.95, 2.9, .4], [-.03, 12.88, 3.9, .24], [.05, 12.8, 4.8, .05]], 5, 7)
    add('carrot', v, f, CARROT, 60)
    c = [ball((x * .85, 13.9, 1.93), (.3, .36, .2), 9, 6) for x in (-1, 1)]
    c += [ball((sin(a) * 1.5, 12.55 - cos(a * 1.6) * .55, 1.86 + .15 * cos(a)), .17, 7, 5) for a in (-.75, -.45, -.15, .15, .45, .75)]
    c += [ball((0, y, z), .3, 8, 6) for y, z in ((10.1, 3.05), (8.9, 3.28), (7.8, 3.05))]
    v, f = many(*c)
    add('coal', v, f, COAL, 60)
    v, f = both(tube([[.45, 14.55, 1.75, .1], [.9, 14.5, 1.8, .15], [1.45, 14.75, 1.5, .08]], 4, 6))
    add('angry brows', v, f, COAL, 60)
    v, f = lathe([(1.0, 0), (3.0, .0), (3.1, .16), (2.95, .3), (1.9, .34), (1.78, 1.2), (1.85, 2.9), (1.9, 3.05), (1.7, 3.12), (.01, 3.05)], (.1, 14.85, -.1), 16, (-.08, 0, -.1))
    add('top hat', v, f, COAL, 40)
    v, f = lathe([(1.88, 0), (1.95, .05), (1.92, .65), (1.84, .7)], (.13, 15.22, -.12), 16, (-.08, 0, -.1))
    add('hat band', v, f, REDG, 40)
    v, f = furring((0, 11.25, 0), 2.15, .62, 20, 6, (.06, 0, .05), .12, freq=3)
    add('scarf', v, f, COAT, 180)
    v, f = tube([[1.3, 11.2, 1.9, .5], [1.6, 10.3, 2.75, .62], [1.75, 9.0, 3.1, .66], [1.9, 7.9, 3.2, .66]], 8, 8, flat=(.3, 1), up=(0, .3, 1))
    v2, f2 = many(*[tube([[1.3 + k * .32, 7.95, 3.2, .1], [1.3 + k * .33, 7.3, 3.3, .08]], 1, 4) for k in range(4)])
    v, f = many((v, f), (v2, f2))
    add('scarf tail', v, f, COAT, 60)
    # 肩上的發射筒
    ax = V((0, cos(.7), sin(.7)))
    R = (.7, 0, 0)
    tu, ro, tip, br = [], [], [], []
    for x in (-1, 1):
        for y in (-.62, .62):
            o = V((x * 4.1, 10.1, 1.0)) + ax.cross(V((1, 0, 0))) * y * 1.35
            tu += [lathe([(.62, -3.8), (.72, -3.7), (.72, 3.7), (.8, 3.75), (.8, 4.05), (.6, 4.05), (.58, 3.2)], o, 8, R)]
            ro += [lathe([(.81, a), (.84, a + .05), (.84, a + .5), (.81, a + .55)], o, 8, R) for a in (-2.6, 2.2)]
            tip += [lathe([(.52, 3.2), (.5, 4.2), (.3, 4.9), (.04, 5.3)], o, 8, R)]
        br += [tube([[x * 2.6, 9.4, .3], [x * 4.1, 10.1, 1.0]], 1, 8, .45), box((.5, 3.2, .9), (x * 4.1, 10.1, 1.0), R, .1)]
    for p, n, m, s in ((tu, 'launch tubes', STEEL, 50), (ro, 'tube bands', REDG, 50), (tip, 'warheads', GOLD, 50), (br, 'brackets', COAL, 40)):
        v, f = many(*p)
        add(n, v, f, m, s)
    # 樹枝手臂
    a = [tube([[2.6, 8.9, .8, .24], [4.1, 7.8, 2.0, .2], [5.2, 7.9, 3.4, .14]], 5, 6), tube([[4.9, 7.8, 3.0, .13], [5.8, 8.6, 3.6, .05]], 2, 5), tube([[5.0, 7.85, 3.2, .12], [5.0, 7.2, 4.4, .05]], 2, 5), tube([[5.1, 7.9, 3.3, .12], [5.5, 8.1, 4.5, .05]], 2, 5)]
    v, f = both(many(*a))
    add('twigs', v, f, WOODD, 60)


# ======================================================================
#  房子
# ======================================================================
def snowroof(name, W, base, H, D, inset, th, n=(24, 14), amp=1., droop=.5):
    """屋頂積雪：沿屋面起伏的厚殼。W 半寬、base 屋簷高、H 屋脊高、D 半深"""
    line = lambda x: base + H * (1 - abs(x) / W)
    rnd = lambda x: math.sqrt(x * x + (W * .09) ** 2) - W * .02

    def top(u, w):
        x, z = (2 * u - 1) * (W - inset), (2 * w - 1) * D
        e = min(1, (1 - abs(2 * u - 1)) * 9 + .0) ** .5
        g = min(1, (1 - abs(2 * w - 1)) * 7 + .0) ** .5
        k = th * (.35 + .65 * e * g) * (1 + amp * .45 * noise.noise(V((x * 1.9 / W * 3, z * 2.4 / D * 1.6, base))))
        edge = smo(.86, 1, abs(2 * u - 1)) * droop * (.4 + .9 * abs(noise.noise(V((z * 5 / D, x, 3)))))
        s = 1 if x > 0 else -1
        return V((x + s * edge * .35, line(rnd(x)) + k - edge, z + (1 if z > 0 else -1) * (1 - g) * -.0))
    bot = lambda u, w: V((top(u, w).x, min(line(top(u, w).x) - .02, top(u, w).y - .12 * th - .02), (2 * w - 1) * D))
    a, fa = grid(top, *n, True)
    b, fb = grid(bot, *n)
    o, w = len(a), n[1] + 1
    rim = [i * w for i in range(n[0] + 1)] + [n[0] * w + j for j in range(1, w)] + [i * w + n[1] for i in range(n[0] - 1, -1, -1)] + [j for j in range(n[1] - 1, 0, -1)]
    f = fa + [tuple(q + o for q in x) for x in fb] + [(rim[i], rim[(i + 1) % len(rim)], rim[(i + 1) % len(rim)] + o, rim[i] + o) for i in range(len(rim))]
    ob = add(name, a + b, f, SNOWM, 62)
    fixnormals(ob)
    return ob


def slab(W, base, H, D, t):  # 兩片斜屋面
    out = []
    for s in (-1, 1):
        L = math.hypot(W, H)
        out.append(box((L, t, 2 * D), (s * W / 2, base + H / 2 - t / 2, 0), (0, 0, -s * math.atan2(H, W)), .06))
    return many(*out)


def gablewall(w, y, h, z, t):
    q = [V((x, yy, zz)) for zz in (z + t / 2, z - t / 2) for x, yy in ((-w, y), (w, y), (0, y + h))]
    return q, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]


def window(cx, cy, w, h, z, axis, s, fr=.3):
    """窗框加十字窗櫺；axis 'z' 表示朝 ±z，'x' 朝 ±x。z 是框的外緣"""
    B = []

    def b(size, u, v, d):
        p = (cx + u, cy + v, s * d) if axis == 'z' else (s * d, cy + v, cx + u)
        B.append(box(size if axis == 'z' else (size[2], size[1], size[0]), p, bev=0))
    b((w + 2 * fr, fr, .5), 0, h / 2 + fr / 2, z)
    b((w + 2 * fr + .3, fr, .7), 0, -h / 2 - fr / 2, z)
    b((fr, h, .5), -w / 2 - fr / 2, 0, z)
    b((fr, h, .5), w / 2 + fr / 2, 0, z)
    b((fr * .45, h, .2), 0, 0, z + .02)
    b((w, fr * .45, .2), 0, 0, z + .02)
    return many(*B)


def stonecolor(p, n):
    k = .75 + .45 * (noise.cell(p * .9 + V((.3, .3, .3))) % 1)
    return [x * k for x in mixc(lin('#8d5a4c'), lin('#8f8a86'), noise.cell(p * .9 + V((7, 3, 1))) % 1)]


def bulbs(name, pts, r):
    for k, m in enumerate((GLOWR, GLOWW, GLOWG, GLOWB)):
        q = pts[k::4]
        if q:
            v, f = many(*[ball(p, (r, r * 1.3, r), 5, 3) for p in q])
            add(f'{name} {k + 1}', v, f, m, 180)


def cabin():
    model('cabin')
    r, pitch = .68, 1.2
    log, ends = [], []
    for i in range(8):
        y = .55 + i * pitch
        for s in (-1, 1):
            if y < 8.6:
                j = random.uniform(-.25, .25)
                log.append(tube([[-11.3 + j, y, s * 9.68], [11.3 + j, y, s * 9.68]], 1, 8, r))
                ends += [lathe([(r * .86, 0), (r * .8, .03)], (e * 11.3 + j, y, s * 9.68), 8, (0, 0, -e * pi / 2)) for e in (-1, 1)]
            y2 = y + pitch / 2
            if y2 < 8.7:
                j = random.uniform(-.25, .25)
                log.append(tube([[s * 10.18, y2, -10.9 + j], [s * 10.18, y2, 10.9 + j]], 1, 8, r))
                ends += [lathe([(r * .86, 0), (r * .8, .03)], (s * 10.18, y2, e * 10.9 + j), 8, (e * pi / 2, 0, 0)) for e in (-1, 1)]
    v, f = many(*log)
    add('logs', v, f, WOOD, 50)
    v, f = many(*ends)
    add('log ends', v, f, WOODL, 30)
    v, f = box((19.6, 9, 18.6), (0, 4.4, 0))
    add('chinking', v, f, WOODD, 0)
    st = []
    for s in (-1, 1):
        x = -11
        while x < 10.9:
            w = min(random.uniform(1.6, 2.8), 11 - x)
            st.append(box((w * .96, random.uniform(1.1, 1.6), 1.7), (x + w / 2, -.25, s * 9.9), (0, random.uniform(-.05, .05), random.uniform(-.03, .03))))
            x += w
        z = -9
        while z < 9:
            w = min(random.uniform(1.6, 2.8), 9.2 - z)
            st.append(box((1.7, random.uniform(1.1, 1.6), w * .96), (s * 10.4, -.25, z + w / 2), (0, random.uniform(-.05, .05), random.uniform(-.03, .03))))
            z += w
    v, f = many(*st)
    add('foundation', v, f, STONE, 0, stonecolor)
    # 屋頂
    pl = []
    for s in (-1, 1):
        for i in range(17):
            x = -10 + i * 1.25
            h = 7.6 * (1 - abs(x) / 12.6)
            pl.append(box((1.12, h, .4), (x, 8.3 + h / 2, s * (9.95 + .06 * (i % 2)))))
    v, f = many(*pl, gablewall(11.6, 8.2, 7.3, 0, 19.4))
    add('gable planks', v, f, WOOD, 30)
    v, f = slab(13.4, 8.15, 8.25, 12.1, .55)
    add('roof', v, f, ROOF, 30)
    br = []
    for s in (-1, 1):
        for e in (-1, 1):
            br.append(box((15.9, 1.0, .35), (e * 6.7, 11.95, s * 12.2), (0, 0, -e * math.atan2(8.25, 13.4)), .06))
        br += [box((.5, 1.2, .5), (0, 16.6, s * 12.25), (0, 0, pi / 4), .06)]
        br += [box((.45, .45, 2.6), (x, 9.0 + 7.2 * (1 - abs(x) / 12.6) - .4, s * 11.0), bev=.05) for x in (-9, 0, 9)]
    v, f = many(*br)
    add('barge boards', v, f, GREEN, 30)
    snowroof('roof snow', 13.4, 8.2, 8.25, 11.8, .7, 1.25, (26, 18), 1., .7)
    ic = []
    for s in (-1, 1):
        for i in range(19):
            z = -11.4 + i * 1.27 + random.uniform(-.3, .3)
            L = random.uniform(.6, 2.0)
            ic.append(lathe([(.02, -L), (.1, -L * .5), (.19, 0)], (s * 13.35, 7.95, z), 5))
    v, f = many(*ic)
    add('icicles', v, f, ICE, 60)
    # 煙囪：禮物要投進去的地方，內口 4 公尺見方
    v, f = many(*[box((1.0 if x else 6.0, 11, 1.0 if z else 6.0), (x, 16, z)) for x, z in ((-2.55, 0), (2.55, 0), (0, -2.55), (0, 2.55))])
    add('chimney core', v, f, WOODD, 0)
    st = []
    for i in range(8):
        y = 11.2 + i * 1.33
        for k in range(4):
            M = Matrix.Rotation(k * pi / 2, 3, 'Y')
            x, cut = -3.15, random.uniform(1.4, 2.6)
            for w in (cut, 2.2, 6.3 - 2.2 - cut):
                q, g = box((w - .12, 1.2, .5), (x + w / 2, y, 3.0 + random.uniform(-.08, .1)), (random.uniform(-.03, .03), random.uniform(-.03, .03), random.uniform(-.02, .02)))
                st.append(([M @ p for p in q], g))
                x += w
    v, f = many(*st)
    add('chimney stones', v, f, STONE, 0, stonecolor)
    v, f = many(*[box((1.5 if x else 7.0, .8, 1.5 if z else 4.0), (x, 21.6, z), bev=.1) for x, z in ((-2.75, 0), (2.75, 0), (0, -2.75), (0, 2.75))])
    add('chimney cap', v, f, STONE, 0, lambda p, n: lin('#77706d'))
    v, f = many(*[tube([[x0, 22.05, z0, .5], [(x0 + x1) / 2, 22.12, (z0 + z1) / 2, .62], [x1, 22.05, z1, .5]], 6, 8, flat=(.55, 1.15), up=(0, 1, 0)) for x0, z0, x1, z1 in ((-3, -2.8, 3, -2.8), (-3, 2.8, 3, 2.8), (-2.8, -3, -2.8, 3), (2.8, -3, 2.8, 3))])
    add('chimney snow', v, f, SNOWM, 180)
    # 門、花圈、窗
    v, f = many(*[box((.8, 5.5, .3), (-1.29 + i * .86, 2.95, 10.42), bev=.05) for i in range(4)])
    add('door', v, f, GREEN, 30)
    v, f = many(box((.5, 6.1, .7), (-2.05, 3.0, 10.42), bev=.06), box((.5, 6.1, .7), (2.05, 3.0, 10.42), bev=.06), box((5.0, .55, .8), (0, 6.15, 10.42), bev=.06), *[box((3.3, .35, .12), (0, y, 10.6), bev=.03) for y in (1.2, 4.9)], *[window(x, 4.6, 4, 3.4, 10.42, 'z', s) for x in (-6.4, 6.4) for s in (-1, 1)], *[window(z, 4.6, 4, 3.4, 10.9, 'x', s) for z in (-4, 4) for s in (-1, 1)])
    add('frames', v, f, WHITE, 30)
    v, f = many(*[box((1.15, 3.9, .22), (x + d * 3.0, 4.6, s * 10.45)) for x in (-6.4, 6.4) for d in (-1, 1) for s in (-1, 1)])
    add('shutters', v, f, GREEN, 30)
    v, f = many(*[tube([[x - 2.4, 2.85, s * 10.65, .14], [x, 2.95, s * 10.7, .24], [x + 2.4, 2.85, s * 10.65, .14]], 6, 7) for x in (-6.4, 6.4) for s in (-1, 1)], tube([[-2.6, 6.55, 10.5, .15], [0, 6.65, 10.55, .28], [2.6, 6.55, 10.5, .15]], 6, 7))
    add('sill snow', v, f, SNOWM, 180)
    v, f = furring((0, 4.0, 10.8), .95, .3, 26, 7, (pi / 2, 0, 0), .9, freq=7)
    add('wreath', v, f, LEAF, 0)
    v, f = many(*[ball((sin(a) * .95, 4.0 + cos(a) * .95, 11.08), .12, 7, 5) for a in (.3, 1.2, 2.1, 4.2, 5.1, 5.9)], ball((0, 3.05, 11.1), .17, 8, 6), *[tube([[0, 3.05, 11.1, .06], [x * .3, 3.3, 11.15, .14], [x * .6, 3.1, 11.15, .15], [x * .3, 2.95, 11.1, .1], [0, 3.05, 11.1, .05]], 8, 6, flat=(.4, 1), up=(0, 0, 1)) for x in (-1, 1)])
    add('wreath bow', v, f, REDG, 60)
    v, f = many(ball((1.1, 2.7, 10.7), .15, 8, 6))
    add('door knob', v, f, GOLD, 76)
    v, f = many(box((5.4, .5, 1.6), (0, .0, 11.4), bev=.1), box((6.4, .5, 2.8), (0, -.4, 11.8), bev=.1))
    add('steps', v, f, STONE, 0, lambda p, n: lin('#8b8784'))
    v, f = both(many(box((.5, .8, .5), (2.9, 5.2, 10.95), bev=.05)))
    add('porch lamps', v, f, GLOWW, 0)
    v, f = both(many(lathe([(.42, 0), (.1, .4)], (2.9, 5.6, 10.95), 6), box((.6, .12, .6), (2.9, 4.75, 10.95))))
    add('porch lamp caps', v, f, COAL, 0)
    P = []
    for s in (-1, 1):
        for e in (-1, 1):
            for i in range(9):
                t = (i + .5) / 9
                P.append((e * 13.3 * (1 - t), 7.75 + 8.2 * t - .35 + .12 * (i % 2), s * 12.5))
        for i in range(12):
            P.append((s * 13.55, 7.75, -11.5 + i * 2.09))
    bulbs('bulbs', P, .2)


def house():
    model('house')
    v, f = many(box((8, 6, 9), (0, 2, 0)), gablewall(4.0, 4.95, 2.85, 0, 8.98))
    add('walls', v, f, PLASTER, 0)
    B = [box((.36, 6, .36), (x * 3.95, 2, z * 4.45), bev=.04) for x in (-1, 1) for z in (-1, 1)]
    B += [box((8.1, .34, .2), (0, 4.75, s * 4.5)) for s in (-1, 1)] + [box((.2, .34, 9), (s * 4.0, 4.75, 0)) for s in (-1, 1)]
    B += [box((.3, 2.6, .2), (0, 6.1, s * 4.5)) for s in (-1, 1)]
    v, f = many(*B)
    add('beams', v, f, WOODD, 0)
    v, f = slab(5.0, 4.6, 3.55, 5.1, .3)
    add('roof', v, f, ROOF, 0)
    snowroof('roof snow', 5.0, 4.62, 3.55, 4.95, .3, .55, (12, 6), .8, .25)
    v, f = box((1.3, 3.0, 1.3), (-2.1, 7.6, -1.6))
    add('chimney', v, f, STONE, 0, lambda p, n: lin('#8a5a4c'))
    v, f = ball((-2.1, 9.15, -1.6), (.85, .3, .85), 8, 4)
    add('chimney snow', v, f, SNOWM, 180)
    v, f = box((1.4, 2.5, .2), (0, .75, 4.56))
    add('door', v, f, GREEN, 0)
    fr = []
    for x in (-2.4, 2.4):
        for s in (-1, 1):
            fr += [box((1.9, .2, .3), (x, 3.85, s * 4.62)), box((2.0, .22, .4), (x, 2.15, s * 4.62)), box((.2, 1.5, .3), (x - .8, 3, s * 4.62)), box((.2, 1.5, .3), (x + .8, 3, s * 4.62)), box((.1, 1.5, .12), (x, 3, s * 4.7))]
    fr += [box((1.8, .22, .32), (0, 2.1, 4.6))]
    for s in (-1, 1):
        fr += [box((.3, .2, 2.0), (s * 4.12, 3.85, 0)), box((.4, .22, 2.1), (s * 4.12, 2.15, 0)), box((.12, 1.5, .1), (s * 4.2, 3, 0))]
    v, f = many(*fr)
    add('frames', v, f, WHITE, 0)
    P = [(e * 4.95 * (1 - (i + .5) / 6), 4.45 + 3.5 * (i + .5) / 6 - .25, 5.2) for e in (-1, 1) for i in range(6)]
    bulbs('bulbs', P, .11)


for fn in (deer, santa, sleigh, gift, rocket, snowman, cabin, house):
    fn()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'strike.blend'), compress=True)
print('saved', OUT / 'strike.blend')
