import bpy, bmesh, math
from mathutils import Vector, Matrix
BASE = r'E:/PASTA DO JOTTA/VAGAS+Linkedin/MEU_GAME/skate_na_rua_3d/personagem/'
sc = bpy.context.scene
vl = bpy.context.view_layer
def sel(objs, ativo=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    vl.objects.active = ativo or objs[0]
# limpa o que este script já gerou
for o in list(bpy.data.objects):
    if o.get('fonte_anim'): bpy.data.objects.remove(o, do_unlink=True)

# ---------------- skate: junta as peças, deita no eixo X, 80 cm, rodas no chão ----------------
if 'Skate' not in bpy.data.objects:
    lp = bpy.data.objects['LP']
    pecas = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent and o.parent.parent == lp]
    vl.update()
    sel(pecas); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join(); skate = vl.objects.active; skate.name = 'Skate'
    for n in ['Sketchfab_model']:
        raiz = bpy.data.objects.get(n)
        if raiz:
            for c in list(raiz.children_recursive):
                if c.type == 'EMPTY': bpy.data.objects.remove(c, do_unlink=True)
            bpy.data.objects.remove(raiz, do_unlink=True)
    me = skate.data
    P = [v.co.copy() for v in me.vertices]
    mn = Vector([min(p[i] for p in P) for i in range(3)]); mx = Vector([max(p[i] for p in P) for i in range(3)])
    dim = mx - mn; c = (mn + mx) / 2
    eix = sorted(range(3), key=lambda i: -dim[i])        # comprimento, largura, altura
    L, Wd, H = eix
    M = Matrix.Identity(3)
    rows = [None] * 3
    for novo, velho in ((0, L), (1, Wd), (2, H)):
        r = [0, 0, 0]; r[velho] = 1; rows[novo] = r
    R = Matrix(rows)
    if R.determinant() < 0: rows[1] = [-x for x in rows[1]]; R = Matrix(rows)
    k = .80 / dim[L]
    for v in me.vertices: v.co = (R @ (v.co - c)) * k
    # rodas embaixo: a metade com mais vértices de roda (mais densa) fica para baixo
    zs = [v.co.z for v in me.vertices]
    alto = sum(1 for z in zs if z > 0); baixo = len(zs) - alto
    if alto > baixo:
        for v in me.vertices: v.co = Vector((v.co.x, -v.co.y, -v.co.z))
    zmin = min(v.co.z for v in me.vertices)
    for v in me.vertices: v.co.z -= zmin
    skate.location = (0, 0, 0); skate.rotation_euler = (0, 0, 0); skate.scale = (1, 1, 1)
    me.update()
skate = bpy.data.objects['Skate']
# topo do shape (lixa): maior z na faixa central do comprimento
zs_c = [v.co.z for v in skate.data.vertices if abs(v.co.x) < .2]
DECK = max(zs_c)

# ---------------- personagem Mixamo: escala em metros, sem a animação parada ----------------
arm = bpy.data.objects['Armature']
corpo = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == arm]
if arm.animation_data:
    arm.animation_data.action = None
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for b in arm.pose.bones: b.matrix_basis = Matrix.Identity(4)
if abs(arm.scale.x - 1) > 1e-4 or arm.rotation_euler.x != 0:
    sel([arm] + corpo, arm); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
vl.update()
pb = {b.name.split(':')[-1]: b for b in arm.pose.bones}
db = {b.name.split(':')[-1]: b for b in arm.data.bones}
def W(o, v): return o.matrix_world @ v

# ---------------- fonte das animações (nosso esqueleto) ----------------
antes = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=BASE + 'animacoes_base.glb')
fonte = [o for o in bpy.data.objects if o not in antes]
for o in fonte:
    o['fonte_anim'] = 1
    if o.type == 'MESH': o.hide_set(True); o.hide_render = True
src = bpy.data.objects['Esqueleto']
src.animation_data.action = None
for t in list(src.animation_data.nla_tracks): src.animation_data.nla_tracks.remove(t)
src.data.pose_position = 'REST'; vl.update()
# escala do personagem pela perna (para os pés caírem no shape)
leg_s = W(arm, db['LeftUpLeg'].head_local).z - W(arm, db['LeftFoot'].head_local).z
leg_m = .92 - .085
k = leg_m / leg_s
if abs(k - 1) > .01:
    sel([arm] + corpo, arm)
    bpy.ops.transform.resize(value=(k, k, k), center_override=(0, 0, 0))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vl.update()
# o nosso esqueleto anda em cima de um shape com topo a 0,105 m; ajusta para o topo deste skate
dz = DECK - .105
# ---------------- retarget ----------------
mapa = {
    'Spine': ('peito', 0), 'Spine1': ('pescoco', 0), 'Spine2': ('pescoco', 0),
    'LeftShoulder': ('braco.L', 0), 'LeftArm': ('antebraco.L', 0), 'LeftForeArm': ('mao.L', 0), 'LeftHand': ('mao.L', 1),
    'RightShoulder': ('braco.R', 0), 'RightArm': ('antebraco.R', 0), 'RightForeArm': ('mao.R', 0), 'RightHand': ('mao.R', 1),
    'LeftUpLeg': ('canela.L', 0), 'LeftLeg': ('pe.L', 0), 'LeftFoot': ('pe.L', .55),
    'RightUpLeg': ('canela.R', 0), 'RightLeg': ('pe.R', 0), 'RightFoot': ('pe.R', .55),
}
U_s = (W(arm, db['LeftUpLeg'].head_local) + W(arm, db['RightUpLeg'].head_local)) / 2
U_m = Vector((0, 0, .92)); H_s = W(arm, db['Hips'].head_local)
vaz = bpy.data.objects.new('alvo_hips', None); sc.collection.objects.link(vaz); vaz['fonte_anim'] = 1
vaz.parent = src; vaz.parent_type = 'BONE'; vaz.parent_bone = 'quadril'
vl.update(); vaz.matrix_world = Matrix.Translation(U_m + (H_s - U_s))
src.location.z = dz
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
c = pb['Hips'].constraints.new('COPY_LOCATION'); c.target = vaz
c = pb['Hips'].constraints.new('DAMPED_TRACK'); c.target = src; c.subtarget = 'peito'
for nome, (alvo, ht) in mapa.items():
    c = pb[nome].constraints.new('DAMPED_TRACK'); c.target = src; c.subtarget = alvo; c.head_tail = ht
for n, b in pb.items():
    if 'Hand' in n and any(f in n for f in ('Index', 'Middle', 'Ring', 'Pinky')):
        b.rotation_mode = 'XYZ'; b.rotation_euler.x = math.radians(25)
src.data.pose_position = 'POSE'
clipes = ['andar', 'remar', 'ollie', 'agachar', 'queda']
feitos = {}
arm.animation_data_create()
for nome in clipes:
    act = bpy.data.actions[nome]
    src.animation_data.action = act
    try: src.animation_data.action_slot = act.slots[0]
    except Exception: pass
    a, b = map(int, act.frame_range)
    sel([arm]); bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    arm.animation_data.action = None
    bpy.ops.nla.bake(frame_start=a, frame_end=b, only_selected=False, visual_keying=True, clear_constraints=False, use_current_action=False, bake_types={'POSE'})
    novo = arm.animation_data.action; novo.name = nome + '_skate'; novo.use_fake_user = True
    feitos[nome] = (novo, a)
    bpy.ops.object.mode_set(mode='OBJECT')
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for nome in clipes:
    act, a = feitos[nome]
    tr = arm.animation_data.nla_tracks.new(); tr.name = nome
    st = tr.strips.new(nome, a, act); st.name = nome
for o in list(bpy.data.objects):
    if o.get('fonte_anim'): bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    if a.users == 0 and not a.use_fake_user: bpy.data.actions.remove(a)
arm.name = 'Skatista'
# ---------------- exporta ----------------
sel([arm] + corpo, arm)
bpy.ops.export_scene.gltf(filepath=BASE + 'skatista.glb', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS')
sel([skate])
bpy.ops.export_scene.gltf(filepath=BASE + 'prancha.glb', use_selection=True, export_animations=False)
print('ok DECK', DECK, 'k', k)
