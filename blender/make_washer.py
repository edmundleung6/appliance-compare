# Blender 4.5 headless: blender -b -P make_washer.py -- spec.json
# 參數化洗衣機：倒角機身 + 相片貼圖正面（門位真實開洞）+ 滾筒內腔 + 玻璃門 + 腳
import bpy, bmesh, json, sys, math, os
from mathutils import Vector

spec = json.load(open(sys.argv[sys.argv.index('--') + 1]))
W, D, H = spec['w'] / 1000, spec['d'] / 1000, spec['h'] / 1000
foot = 0.014
BH = H - foot
dx, dy, dr = spec['door']['x'], spec['door']['y'], spec['door']['r']
out = spec['out']
render = spec.get('render')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, color=(1, 1, 1, 1), rough=.4, metal=0., **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m


def img_mat(name, path, rough=.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path)
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .3
    return m


def finish(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.shade_smooth()
    return o


def box(name, sx, sy, sz, loc, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width = bevel
        md.segments = 5
        md.limit_method = 'ANGLE'
        bpy.ops.object.modifier_apply(modifier='bev')
    return o


def cyl(name, r, depth, loc, rot=(math.pi / 2, 0, 0), verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    return o


def boolean(target, cutter, op='DIFFERENCE'):
    md = target.modifiers.new('b', 'BOOLEAN')
    md.operation = op
    md.object = cutter
    md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier='b')
    bpy.data.objects.remove(cutter, do_unlink=True)


# 座標：x 左右，y 前後（+y 向前=正面），z 高。three.js 導出時 glTF 會轉為 y 上。
cx = (dx - .5) * W
cz = foot + BH - dy * BH
R = dr * W

# 機身（倒角）
body = box('body', W, D, BH, (0, 0, foot + BH / 2), bevel=.014)
# 滾筒腔：由正面向內開洞
cav = cyl('cav', R * .93, D * .78 + .06, (cx, D / 2 - D * .39 + .03, cz))
n0=len(body.data.vertices)
boolean(body, cav)
print('BODYVERTS',n0,len(body.data.vertices))
finish(body, mat('paint', (.93, .94, .95, 1), .28, 0., Coat_Weight=.6, Coat_Roughness=.12))

# 正面相片板（開洞，UV 依位置）
plate = box('front', W * .992, .004, BH * .992, (0, D / 2 + .0021, foot + BH / 2))
hole = cyl('hole', R * .93, .05, (cx, D / 2, cz))
boolean(plate, hole)
bm0 = bmesh.new(); bm0.from_mesh(plate.data); bmesh.ops.triangulate(bm0, faces=bm0.faces[:]); bmesh.ops.remove_doubles(bm0, verts=bm0.verts, dist=1e-6); bm0.to_mesh(plate.data); bm0.free()
print('PLATEVERTS',len(plate.data.vertices))
bm = bmesh.new(); bm.from_mesh(plate.data)
uv = bm.loops.layers.uv.verify()
for f in bm.faces:
    for l in f.loops:
        v = l.vert.co
        l[uv].uv = ((v.x + W * .992 / 2) / (W * .992), (v.z - (foot + BH / 2) + BH * .992 / 2) / (BH * .992))
bm.to_mesh(plate.data); bm.free()
finish(plate, img_mat('frontimg', spec['front']), smooth=False)

# 背板
if spec.get('back'):
    bk = box('back', W * .992, .004, BH * .992, (0, -D / 2 - .0021, foot + BH / 2))
    bm = bmesh.new(); bm.from_mesh(bk.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            v = l.vert.co
            l[uv].uv = (1 - (v.x + W * .992 / 2) / (W * .992), (v.z - (foot + BH / 2) + BH * .992 / 2) / (BH * .992))
    bm.to_mesh(bk.data); bm.free()
    finish(bk, img_mat('backimg', spec['back']), smooth=False)

# 滾筒內腔：機身開洞後把腔內面改為深色；加內圈同凸條
drum_m = mat('drum', (.025, .027, .032, 1), .6, .3)
body.data.materials.append(drum_m)
for f in body.data.polygons:
    c = body.matrix_world @ f.center
    if c.y < D / 2 + .01 and c.y > -D / 2 + .02 and abs(c.x - cx) < R * 1.0 and abs(c.z - cz) < R * 1.0:
        f.material_index = 1
bpy.ops.mesh.primitive_torus_add(major_radius=R * .9, minor_radius=.011, major_segments=128, minor_segments=20,
                                  location=(cx, D / 2 - .02, cz), rotation=(math.pi / 2, 0, 0))
lip = bpy.context.active_object
finish(lip, mat('lip', (.6, .62, .66, 1), .3, .9))


# 內襯：獨立深色圓筒（前端開口），蓋住腔內任何破面
liner = cyl('liner', R * .9, D * .7, (cx, D / 2 - D * .35 - .01, cz))
bm = bmesh.new(); bm.from_mesh(liner.data)
fr = max(bm.faces, key=lambda f: f.calc_center_median().y)
bmesh.ops.delete(bm, geom=[fr], context='FACES')
bm.to_mesh(liner.data); bm.free()
finish(liner, drum_m)

# 門圈 + 膠圈 + 玻璃
ring = bpy.data.objects.new('ring', None)
bpy.ops.mesh.primitive_torus_add(major_radius=R * .98, minor_radius=.014, major_segments=128, minor_segments=24,
                                  location=(cx, D / 2 + .012, cz), rotation=(math.pi / 2, 0, 0))
ring = bpy.context.active_object
finish(ring, mat('ringm', (.78, .8, .84, 1), .18, .85))
bpy.ops.mesh.primitive_torus_add(major_radius=R * .9, minor_radius=.02, major_segments=128, minor_segments=24,
                                  location=(cx, D / 2 - .004, cz), rotation=(math.pi / 2, 0, 0))
gas = bpy.context.active_object
finish(gas, mat('gasket', (.05, .055, .06, 1), .7))
h = min(.05, R * .18)
Rs = (R * R * .86 + h * h) / (2 * h)
bpy.ops.mesh.primitive_uv_sphere_add(radius=Rs, segments=96, ring_count=48, location=(cx, D / 2 + .012 + h - Rs, cz), rotation=(-math.pi / 2, 0, 0))
gl = bpy.context.active_object
bpy.ops.object.transform_apply(rotation=True)
bm = bmesh.new(); bm.from_mesh(gl.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < Rs - h - .0005], context='VERTS')
bm.to_mesh(gl.data); bm.free()
gl.name = 'glass'
finish(gl, mat('glassm', (.85, .9, .95, 1), .03, 0., Transmission_Weight=1., IOR=1.45, Alpha=1.))


# 側板（官方側面相）
def side_plate(path, sign, flip):
    sp = box('side', .004, D * .992, BH * .992, (sign * (W / 2 + .0021), 0, foot + BH / 2))
    bm = bmesh.new(); bm.from_mesh(sp.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            v = l.vert.co
            u = (v.y + D * .992 / 2) / (D * .992)
            l[uv].uv = ((1 - u) if flip else u, (v.z - (foot + BH / 2) + BH * .992 / 2) / (BH * .992))
    bm.to_mesh(sp.data); bm.free()
    finish(sp, img_mat('sideimg', path), smooth=False)
if spec.get('side'): side_plate(spec['side'], 1, spec.get('flip_r', False))
if spec.get('side_l'): side_plate(spec['side_l'], -1, spec.get('flip_l', False))

# 腳
dark = mat('feet', (.06, .065, .07, 1), .6)
for sx in (-1, 1):
    for sy in (-1, 1):
        f = cyl('foot', .02, foot, (sx * (W / 2 - .05), sy * (D / 2 - .05), foot / 2), rot=(0, 0, 0), verts=24)
        finish(f, dark)

# 輸出
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88,
                          export_yup=True, export_apply=True)
print('EXPORTED', out, os.path.getsize(out))

if render:
    for nm in spec.get('hide',[]):
        bpy.data.objects[nm].hide_render = True
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = 256
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 92
    BG = (.937, .914, .859, 1)  # #efe9db 同網站卡片底色一致
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    nt = w.node_tree
    nt.nodes['Background'].inputs['Strength'].default_value = 1.0
    nt.nodes['Background'].inputs['Color'].default_value = BG
    # 地面：奶油色，無縫
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    fl = bpy.context.active_object; fl.is_shadow_catcher = True
    # 柔光：主光（大面積）+ 補光 + 邊緣光
    def area(loc, energy, size, target=(0, 0, .4), color=(1, 1, 1)):
        bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.active_object
        L.data.energy = energy; L.data.size = size; L.data.color = color
        L.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((1.8, 2.4, 2.6), 120, 2.2)
    area((-2.4, 1.6, 1.4), 30, 2.5, color=(.95, .97, 1))
    area((-1.2, -2.2, 1.8), 40, 2.0)
    res = spec.get('res', 1100)
    sc.render.resolution_x = sc.render.resolution_y = res
    cams = spec.get('cams') or {'hero': ((1.55, 1.9, .95), 62)}
    for name, (pos, lens) in cams.items():
        bpy.ops.object.camera_add(location=pos)
        cam = bpy.context.active_object
        cam.data.lens = lens
        tgt = Vector((0, 0, H * .47))
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.camera = cam
        sc.render.filepath = render.replace('.png', '_%s.jpg' % name)
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(cam)
