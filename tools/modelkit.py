"""Blender 建模共用工具：材質與幾何。make_models.py 和 make_film.py 都用它。

一律用遊戲座標（公尺，+x 右、+y 上、-z 前），add() 才轉成 Blender 的 Z 朝上。
"""
import bpy, bmesh, math, os, pathlib, random
from math import sin, cos, pi, tau
from mathutils import Vector as V, Matrix, Euler, noise

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(os.environ.get('MODEL_OUT', ROOT / 'assets/models'))
OUT.mkdir(parents=True, exist_ok=True)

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


def fixnormals(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if ob['smooth']:
        ob.data.set_sharp_from_angle(angle=math.radians(ob['smooth']))


def save(name):
    for k in bpy.data.shape_keys:  # 新形狀鍵的預設值是 1，全部歸零才是基準表情
        for b in k.key_blocks[1:]:
            b.value = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / name), compress=True)
    print('saved', OUT / name)
