import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector, Matrix
PREVIEW = False
BASE = r'E:/PASTA DO JOTTA/VAGAS+Linkedin/MEU_GAME/skate_na_rua_3d/personagem/'
T = BASE
for o in list(bpy.data.objects):
    if o.get('skate_gerado') or (o.name not in ('Camera', 'Empty', 'Light') and o.type != 'CAMERA' and not (o.type == 'EMPTY' and o.empty_display_type == 'IMAGE')):
        bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes):
    if m.users == 0: bpy.data.meshes.remove(m)
ANTES_CENA = set(bpy.data.objects)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
sc = bpy.context.scene
# ---------- fonte das animações (nosso skatista) ----------
bpy.ops.import_scene.gltf(filepath=BASE + 'animacoes_base.glb')
src = bpy.data.objects['Esqueleto']
fonte = [o for o in bpy.data.objects if o not in ANTES_CENA]
for o in fonte:
    if o.type == 'MESH': o.hide_render = True; o.hide_viewport = True
src.animation_data.action = None
for t in list(src.animation_data.nla_tracks): src.animation_data.nla_tracks.remove(t)
src.data.pose_position = 'REST'
# ---------- personagem realista ----------
antes = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=BASE + 'survivor.glb')
novos = [o for o in bpy.data.objects if o not in antes]
arm = [o for o in novos if o.type == 'ARMATURE'][0]
body = max([o for o in novos if o.type == 'MESH'], key=lambda o: len(o.data.vertices))
olhos = [o for o in novos if o.type == 'MESH' and o is not body]
# tira a hierarquia do Sketchfab (mantendo a posição no mundo)
for o in novos:
    if o.type == 'MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
novos = [o for o in bpy.data.objects if o not in antes]
olhos = [o for o in novos if o.type == 'MESH' and o is not body]
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in novos: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
for o in novos:
    if o.type == 'EMPTY': bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()
novos = [arm, body] + olhos
# a pose visível vira a pose de repouso (o glTF trouxe o repouso diferente da pose)
for o in [body] + olhos:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT'); bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode='OBJECT')
md = body.modifiers.new('arm', 'ARMATURE'); md.object = arm
pb = {b.name.split(':')[-1].rsplit('_', 1)[0]: b for b in arm.pose.bones}
db = {k: arm.data.bones[v.name] for k, v in pb.items()}
def W(o, v): return o.matrix_world @ v
# escala pelo comprimento da perna
leg_s = (W(arm, db['LeftUpLeg'].head_local).z - W(arm, db['LeftFoot'].head_local).z)
leg_m = .92 - .085
k = leg_m / leg_s
bpy.ops.object.select_all(action='DESELECT')
for o in novos: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.transform.resize(value=(k, k, k), center_override=(0, 0, 0))
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for m in body.modifiers:
    if m.type == 'ARMATURE': m.object = arm
if not any(m.type == 'ARMATURE' for m in body.modifiers):
    md = body.modifiers.new('arm', 'ARMATURE'); md.object = arm
body.parent = arm; body.matrix_parent_inverse = arm.matrix_world.inverted()
bpy.context.view_layer.update()
pele = body.data.materials[0]
for o in olhos:
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    g = o.vertex_groups.new(name=[b.name for b in arm.data.bones if 'Head' in b.name and 'Top' not in b.name][0]); g.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    o.parent = arm; o.matrix_parent_inverse = arm.matrix_world.inverted()
    md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm
print('escala', k, 'altura', max((body.matrix_world @ v.co).z for v in body.data.vertices))

# ---------- roupas a partir do corpo (herdam os pesos do esqueleto) ----------
me = body.data
V = np.array([v.co[:] for v in me.vertices]); NRM = np.array([v.normal[:] for v in me.vertices])
gi = {g.index: g.name.split(':')[-1].rsplit('_', 1)[0] for g in body.vertex_groups}
dom = []
for v in me.vertices:
    gs = sorted(v.groups, key=lambda g: -g.weight)
    dom.append(gi.get(gs[0].group, '') if gs else '')
dom = np.array(dom)
def em(*nomes): return np.isin(dom, [n for n in nomes])
def lados(*b): return [s + x for x in b for s in ('Left', 'Right')]
z = V[:, 2]
ZH = W(arm, db['Hips'].head_local).z
ZN = W(arm, db['Neck'].head_local).z
ZHEAD = W(arm, db['Head'].head_local).z
ZTOP = z.max()
print('ZH', ZH, 'ZN', ZN, 'ZHEAD', ZHEAD, 'ZTOP', ZTOP)
tronco = em('Hips', 'Spine', 'Spine1', 'Spine2', *lados('Shoulder'))
bracos = em(*lados('Arm', 'ForeArm'))
pernas = em('Hips', *lados('UpLeg', 'Leg'))
pes = em(*lados('Foot', 'ToeBase', 'Toe'))
sel_cam = ((tronco & (z > ZH - .07)) | bracos | (em('Neck') & (z < ZN + .02)) | (em(*lados('UpLeg')) & (z > ZH - .07)))
sel_cal = (pernas & (z < ZH + .05)) & ~(em(*lados('Leg')) & (z < .09))
sel_ten = pes | (em(*lados('Leg')) & (z < .17))
sel_luva = em(*lados('Hand'))
sel_bone = em('Head', 'HeadTop') & (((z > ZTOP - .1) & (V[:, 1] > -.02)) | (z > ZTOP - .075))

def uv_cilindro(bm, eixo_de):
    """UV para tecido: cilindro em volta do tronco, das pernas ou do braço (metros × 5)"""
    lay = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            p = l.vert.co
            c, d = eixo_de(p)
            r = p - c; r -= d * r.dot(d)
            ref = Vector((0, -1, 0)) if abs(d.z) > .6 else Vector((0, 0, 1))
            ref = (ref - d * ref.dot(d)).normalized(); b2 = d.cross(ref)
            ang = math.atan2(r.dot(b2), r.dot(ref))
            l[lay].uv = (ang * .13 * 5, (p - c).dot(d) * 5)
    # costura: evita a volta de 2π numa face
    for f in bm.faces:
        us = [l[lay].uv.x for l in f.loops]
        if max(us) - min(us) > .3:
            for l in f.loops:
                if l[lay].uv.x < 0: l[lay].uv.x += 2 * math.pi * .13 * 5

def eixo(p):
    x = p.x
    if abs(x) > .2 and p.z > ZH:                                     # braço (pose A)
        s = Vector((math.copysign(.19, x), 0, ZN - .08)); m = W(arm, db[('Left' if x > 0 else 'Right') + 'Hand'].head_local)
        return s, (m - s).normalized()
    if p.z < ZH - .08:                                               # perna
        return Vector((math.copysign(.1, x), 0, 0)), Vector((0, 0, 1))
    return Vector((0, 0, 0)), Vector((0, 0, 1))

def roupa(nome, sel, off, mat, esp=.006, suave=4, uv=True):
    o = body.copy(); o.data = body.data.copy(); o.name = nome; sc.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    offv = off if np.ndim(off) else np.full(len(V), off)
    for i, v in enumerate(bm.verts): v.co = Vector(V[i] + NRM[i] * offv[i])
    bmesh.ops.delete(bm, geom=[v for i, v in enumerate(bm.verts) if not sel[i]], context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0005)
    for _ in range(suave): bmesh.ops.smooth_vert(bm, verts=bm.verts[:], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    if uv: uv_cilindro(bm, eixo)
    if esp: bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=-esp)
    bm.to_mesh(o.data); bm.free()
    o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception as e: print('normais', e)
    return o

def mat(nome, cor, rough=.8, albedo=None, normal=None, nscale=1.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = rough
    if albedo:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(albedo); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(normal); t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .7
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m
M_FLA = mat('moletom_vermelho', (.5, .035, .03), .92)
M_ESC = mat('moletom_escuro', (.3, .02, .02), .92)
M_CORD = mat('cordao', (.9, .88, .82), .7)
M_JOE = mat('joelheira', (.04, .04, .045), .5)
M_LUVA = mat('luva', (.04, .04, .045), .7)
M_MOCH = mat('mochila', (.16, .3, .32), .75)
M_JEANS = mat('calca_cargo', (.2, .18, .11), .92)
M_TEN = mat('tenis', (.06, .06, .065), .8)
M_SOLA = mat('sola', (.88, .86, .8), .7)
M_BONE = mat('bone', (.05, .05, .055), .85)
M_BOT = mat('botao', (.85, .82, .75), .4)

off_cam = .016 + np.clip((ZN - .3 - z) * .07, 0, .03) + np.where(bracos, .006, 0)
cam = roupa('Camisa', sel_cam, off_cam, M_FLA, esp=0)
cal = roupa('Calca', sel_cal, .016 + np.clip((ZH - .3 - z) * .06, 0, .035), M_JEANS, esp=0)
ten = roupa('Tenis', sel_ten, .016, M_TEN, esp=0, suave=3, uv=False)
luva = roupa('Luva', sel_luva, .004, M_LUVA, esp=0, suave=2, uv=False)
ten.data.materials.append(M_SOLA)
for p in ten.data.polygons:
    if p.center.z < .03: p.material_index = 1
bone = roupa('Bone', sel_bone, .013, M_BONE, esp=0, suave=5, uv=False)

# aba do boné e botões da camisa: peso total num osso só
def fixa(o, osso):
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    g = o.vertex_groups.new(name=pb[osso].name); g.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    o.parent = arm; md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm
# aba
cab = W(arm, db['Head'].head_local)
fr = min(V[sel_bone][:, 1]) if sel_bone.any() else -.1
bm = bmesh.new(); vs = []
zb = ZTOP - .078
for i in range(15):
    a = math.radians(-75 + i * 150 / 14)
    vs.append((bm.verts.new((math.sin(a) * .095, cab.y + .01 - math.cos(a) * .075, zb)), bm.verts.new((math.sin(a) * .1, cab.y + .01 - math.cos(a) * .15 - .0, zb - .012 * (1 - abs(math.sin(a)))))))
for i in range(14): bm.faces.new([vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]])
bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.006)
mm = bpy.data.meshes.new('aba'); bm.to_mesh(mm); bm.free(); mm.materials.append(M_BONE)
aba = bpy.data.objects.new('BoneAba', mm); sc.collection.objects.link(aba); fixa(aba, 'Head')
def bolha(nome, c, r, m, osso, sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts: v.co = Vector(c) + Vector((v.co.x * r[0], v.co.y * r[1], v.co.z * r[2]))
    mm = bpy.data.meshes.new(nome); bm.to_mesh(mm); bm.free(); mm.materials.append(m)
    for p in mm.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nome, mm); sc.collection.objects.link(o); fixa(o, osso); return o
def caixa(nome, c, d, m, osso, bev=.02):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector(c) + Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=3, affect='EDGES')
    mm = bpy.data.meshes.new(nome); bm.to_mesh(mm); bm.free(); mm.materials.append(m)
    for p in mm.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nome, mm); sc.collection.objects.link(o); fixa(o, osso); return o
def frente_em(zz): return min(V[(np.abs(V[:, 0]) < .03) & (np.abs(z - zz) < .02) & sel_cam][:, 1], default=-.12)
def costas_em(zz): return max(V[(np.abs(V[:, 0]) < .05) & (np.abs(z - zz) < .02) & sel_cam][:, 1], default=.12)
# capuz caído nas costas
bolha('Capuz', (0, costas_em(ZN - .04) + .02, ZN - .02), (.13, .065, .075), M_FLA, 'Spine2')
# bolso canguru
zb_ = ZH + .13
caixa('Bolso', (0, frente_em(zb_) - .016, zb_), (.24, .022, .13), M_FLA, 'Spine', bev=.01)
# cordões
for sx in (-1, 1):
    caixa('Cordao', (sx * .04, frente_em(ZN - .1) - .02, ZN - .12), (.006, .006, .16), M_CORD, 'Spine2', bev=.002)
# punhos e barra mais escuros
HL = np.array(W(arm, db['LeftHand'].head_local)); HR = np.array(W(arm, db['RightHand'].head_local))
dmao = np.minimum(np.linalg.norm(V - HL, axis=1), np.linalg.norm(V - HR, axis=1))
punho = roupa('Punho', bracos & (dmao < .07), .03, M_ESC, esp=0, suave=2, uv=False)
barra = roupa('Barra', tronco & (np.abs(z - (ZH - .06)) < .03), .048, M_ESC, esp=0, suave=2, uv=False)
# joelheiras
for lado in ('Left', 'Right'):
    j = W(arm, db[lado + 'Leg'].head_local)
    fr_ = min(V[(np.abs(V[:, 0] - j.x) < .03) & (np.abs(z - j.z) < .02)][:, 1], default=j.y - .06)
    bolha('Joelheira', (j.x, fr_ - .025, j.z - .01), (.07, .04, .085), M_JOE, lado + 'Leg')
    caixa('BolsoCargo', (j.x + math.copysign(.075, j.x), j.y - .0, j.z + .18), (.03, .12, .14), M_JEANS, lado + 'UpLeg', bev=.012)
# mochila
cz = ZN - .22
caixa('Mochila', (0, costas_em(cz) + .1, cz), (.3, .14, .4), M_MOCH, 'Spine2', bev=.05)
caixa('MochilaBolso', (0, costas_em(cz) + .18, cz - .08), (.22, .05, .16), M_MOCH, 'Spine2', bev=.03)
for sx in (-1, 1):
    caixa('Alca', (sx * .1, frente_em(ZN - .1) + .0, ZN - .14), (.04, .015, .2), M_MOCH, 'Spine2', bev=.005)

# esconde a pele que fica embaixo da roupa (deixa uma faixa na borda)
cobre = (sel_cam & ~em('Neck')) | sel_cal | sel_ten | sel_bone
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
mata = [v for v in bm.verts if cobre[v.index] and all(cobre[e.other_vert(v).index] for e in v.link_edges)]
bmesh.ops.delete(bm, geom=mata, context='VERTS'); bm.to_mesh(me); bm.free()
body.name = 'Corpo'

# ---------- retarget: o esqueleto realista segue o nosso esqueleto ----------
def pt(nome, ht=0.0): return (nome, ht)
mapa = {
    'Spine': pt('peito'), 'Spine1': pt('pescoco'), 'Spine2': pt('pescoco'),
    'LeftShoulder': pt('braco.L'), 'LeftArm': pt('antebraco.L'), 'LeftForeArm': pt('mao.L'), 'LeftHand': pt('mao.L', 1.0),
    'RightShoulder': pt('braco.R'), 'RightArm': pt('antebraco.R'), 'RightForeArm': pt('mao.R'), 'RightHand': pt('mao.R', 1.0),
    'LeftUpLeg': pt('canela.L'), 'LeftLeg': pt('pe.L'), 'LeftFoot': pt('pe.L', .55),
    'RightUpLeg': pt('canela.R'), 'RightLeg': pt('pe.R'), 'RightFoot': pt('pe.R', .55),
}
# quadril: um vazio preso no osso 'quadril' no lugar certo (as juntas do quadril dos dois coincidem)
U_s = (W(arm, db['LeftUpLeg'].head_local) + W(arm, db['RightUpLeg'].head_local)) / 2
U_m = Vector((0, 0, .92))
H_s = W(arm, db['Hips'].head_local)
vaz = bpy.data.objects.new('alvo_hips', None); sc.collection.objects.link(vaz)
vaz.location = U_m + (H_s - U_s)
vaz.parent = src; vaz.parent_type = 'BONE'; vaz.parent_bone = 'quadril'
bpy.context.view_layer.update()
vaz.matrix_world = Matrix.Translation(U_m + (H_s - U_s))
c = pb['Hips'].constraints.new('COPY_LOCATION'); c.target = vaz
c = pb['Hips'].constraints.new('DAMPED_TRACK'); c.target = src; c.subtarget = 'peito'; c.head_tail = 0
for k_, (alvo, ht) in mapa.items():
    c = pb[k_].constraints.new('DAMPED_TRACK'); c.target = src; c.subtarget = alvo; c.head_tail = ht
# dedos levemente fechados
for n, b in pb.items():
    if 'Hand' in n and any(f in n for f in ('Index', 'Middle', 'Ring', 'Pinky')):
        b.rotation_mode = 'XYZ'; b.rotation_euler.x = math.radians(22)

src.data.pose_position = 'POSE'
clipes = ['andar', 'remar', 'ollie', 'agachar', 'queda']
feitos = {}
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); bpy.context.view_layer.objects.active = arm
for nome in clipes:
    act = bpy.data.actions[nome]
    src.animation_data.action = act
    try: src.animation_data.action_slot = act.slots[0]
    except Exception: pass
    a, b = map(int, act.frame_range)
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    arm.animation_data_create(); arm.animation_data.action = None
    bpy.ops.nla.bake(frame_start=a, frame_end=b, only_selected=False, visual_keying=True, clear_constraints=False, use_current_action=False, bake_types={'POSE'})
    novo = arm.animation_data.action; novo.name = nome + '_r'; novo.use_fake_user = True
    feitos[nome] = (novo, a)
    bpy.ops.object.mode_set(mode='OBJECT')
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
arm.animation_data.action = None
for nome in clipes:
    act, a = feitos[nome]
    tr = arm.animation_data.nla_tracks.new(); tr.name = nome
    st = tr.strips.new(nome, a, act); st.name = nome
arm.name = 'Skatista'
# remove a fonte
for o in fonte + [vaz]:
    bpy.data.objects.remove(o, do_unlink=True)
for o in olhos: o.name = 'Olho'
for o in bpy.data.objects:
    if o not in ANTES_CENA: o['skate_gerado'] = 1

if PREVIEW:
    sys.path.insert(0, BASE); import prancha2
    prancha2.construir()
    sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 520; sc.render.resolution_y = 720
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.58, .56, .6, 1)
    camo = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(camo); sc.camera = camo
    camo.location = (0, -4.2, 1.0); camo.rotation_euler = (math.radians(88), 0, 0); camo.data.lens = 55
    l = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); l.data.energy = 3.5; l.rotation_euler = (.9, .25, .4); sc.collection.objects.link(l)
    for nome in clipes:
        for tr in arm.animation_data.nla_tracks: tr.mute = tr.name != nome
        act, a = feitos[nome]; f0, f1 = map(int, act.frame_range)
        sc.frame_set(int(f0 + (f1 - f0) * (.5 if nome != 'agachar' else .9)))
        sc.render.filepath = f'/tmp/sr_{nome}.png'; bpy.ops.render.render(write_still=True)
    for tr in arm.animation_data.nla_tracks: tr.mute = False
    for o in list(bpy.data.objects):
        if o.name.startswith(('Prancha', 'prancha', 'Shape', 'Truck', 'Roda', 'Deck', 'Grip', 'cam', 'sol')) and o.type != 'ARMATURE' and o.parent is None and o not in [arm, body, cam, cal, ten, bone, aba] + olhos:
            pass
# exporta só o personagem
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects:
    if o.get('skate_gerado') and o.type in ('MESH', 'ARMATURE'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=BASE + 'skatista.glb', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_yup=True, export_image_format='WEBP' if False else 'AUTO')
print('ok')
