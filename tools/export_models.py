"""把 strike.blend（任務模型）或 film.blend（動畫）轉成 models.json、film.json，build.py 再放進網頁。

blender -b assets/models/strike.blend -P tools/export_models.py
blender -b assets/models/film.blend -P tools/export_models.py

每個 collection 是一個模型。套用修改器、三角化、算環境光遮蔽（乘進頂點色），再量化並轉成 base64。
每個頂點有位置 int16×3（以模型外框縮放）、法線 int8×3、顏色 uint8×3（sRGB）、
粗糙度、金屬度、特殊（255 換色、128 發光）uint8×3；索引是 uint16。各分量分開存差值，gzip 後比較小。
完全埋在其他零件裡、看不到的三角形會丟掉。src/models.js 負責還原。
形狀鍵會存成每個頂點的位移（m 是名稱清單，接在索引後面）；有形狀鍵的物件不要再加修改器。
"""
import bpy, base64, json, math, pathlib
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

ROOT = pathlib.Path(bpy.data.filepath).resolve().parent
RAYS = 64
DIRS = []
for i in range(RAYS):  # 餘弦分布的半球
    r, a = math.sqrt((i + .5) / RAYS), i * 2.399963
    DIRS.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)))
srgb = lambda x: 12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055
byte = lambda x: max(0, min(255, round(x * 255)))
dg = bpy.context.evaluated_depsgraph_get()
out, total = {}, 0

for c in bpy.context.scene.collection.children:
    keys = []
    for ob in c.all_objects:
        if ob.type == 'MESH' and ob.data.shape_keys:
            keys += [k.name for k in ob.data.shape_keys.key_blocks[1:] if k.name not in keys]
    tri = []  # (3 個 (位置, 法線, 顏色, 形狀鍵位移), 材質)
    for ob in c.all_objects:
        if ob.type != 'MESH' or ob.hide_render:
            continue
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        W, WN = ob.matrix_world.copy(), ob.matrix_world.to_3x3().inverted().transposed()
        # 先全部抄成 Python 的值，不留對網格的參照
        co = [W @ v.co for v in me.vertices]
        nor = [WN @ n.vector for n in me.corner_normals]
        ca = me.color_attributes.get('Col')
        ca = ca and [tuple(d.color[:3]) for d in ca.data]
        vi = [l.vertex_index for l in me.loops]
        mats = [s.material for s in ob.material_slots]
        mo = None
        if ob.data.shape_keys:
            kb = ob.data.shape_keys.key_blocks
            mo = [tuple(round(x, 5) for n in keys for x in ((kb[n].data[i].co - kb[0].data[i].co) if n in kb else (0, 0, 0))) for i in range(len(co))]
        for t in me.loop_triangles:
            if t.area < 1e-9:
                continue
            tri.append(([(co[vi[l]], nor[l], ca[vi[l]] if ca else (1, 1, 1), mo[vi[l]] if mo else (0,) * (3 * len(keys))) for l in t.loops], mats[t.material_index]))
        ev.to_mesh_clear()
    pts = [p for t, _ in tri for p, *_ in t]
    bvh = BVHTree.FromPolygons(pts, [(i, i + 1, i + 2) for i in range(0, len(pts), 3)])
    lo = V([min(p[k] for p in pts) for k in range(3)])
    hi = V([max(p[k] for p in pts) for k in range(3)])
    # 遮蔽的探測距離跟著模型大小走，太遠會整個變髒
    reach, eps = (hi - lo).length * .13, (hi - lo).length * .0006
    memo = {}

    def ao(p, n):
        k = tuple(round(x, 3) for x in (*p, *n))
        if k not in memo:
            u = n.orthogonal().normalized()
            w, s, buried = n.cross(u), 0, 0
            for x, y, z in DIRS:
                d = u * x + w * y + n * z
                _, hn, _, dist = bvh.ray_cast(p + n * eps, d)
                if dist is not None and hn.dot(d) > 0:
                    buried += 1
                elif dist is not None and dist < reach:  # 打到背面代表點埋在別的零件裡，不算
                    s += 1 - dist / reach
            memo[k] = 1 - .85 * s / RAYS, buried == RAYS
        return memo[k]
    seen, ib, kept = {}, [], 0
    size = max(abs(x) for x in (*lo, *hi))
    for t, m in tri:
        glow = m.get('glow', 0)
        if not any(any(q[3]) for q in t) and all(ao(p, n.normalized())[1] for p, n, *_ in t) and ao((t[0][0] + t[1][0] + t[2][0]) / 3, (t[1][0] - t[0][0]).cross(t[2][0] - t[0][0]).normalized())[1]:
            continue
        kept += 1
        for p, n, k, mv in t:
            n = n.normalized()
            o = 1 if glow else ao(p, n)[0]
            rgb = [byte(srgb(max(0, min(1, a * b * o)))) for a, b in zip(m['rgb'], k)]
            q = [round(x / size * 32767) for x in (p.x, p.z, -p.y)]  # 轉回遊戲座標
            r = (*q, *[round(x * 127) for x in (n.x, n.z, -n.y)], *rgb,
                 byte(m['rough']), byte(m['metal']), 255 if m.get('tint') else 128 if glow else 0,
                 *[round(x / size * 16383) for j in range(0, len(mv), 3) for x in (mv[j], mv[j + 2], -mv[j + 1])])
            if r not in seen:
                seen[r] = len(seen)
            ib.append(seen[r])
    assert len(seen) < 65536, c.name
    data = b''
    cols = list(zip(*seen))
    for j, a in enumerate([*cols[:12], ib, *cols[12:]]):
        d = [(x - y) & 65535 for x, y in zip(a, (0, *a))]
        data += bytes(x & 255 for x in d) + (bytes(x >> 8 for x in d) if j < 3 or j >= 12 else b'')
    out[c.name] = dict(s=round(size, 5), n=len(seen), i=len(ib), d=base64.b64encode(data).decode(), **(dict(m=keys) if keys else {}))
    total += kept
    print(f'{c.name:10} 三角形 {kept:6}  頂點 {len(seen):6}')

f = ROOT / ('models.json' if pathlib.Path(bpy.data.filepath).stem == 'strike' else pathlib.Path(bpy.data.filepath).stem + '.json')
f.write_text(json.dumps(out), encoding='utf-8')
print('總三角形', total, ' ', f.stat().st_size // 1024, 'KB')
