# Anima o personagem do Mixamo com o PRÓPRIO esqueleto: só gira articulações (IK nas pernas,
# rotações nos braços/coluna/cabeça). A malha não é editada nem esticada.
import bpy, math
from mathutils import Vector, Matrix, Euler
BASE = r'E:/PASTA DO JOTTA/VAGAS+Linkedin/MEU_GAME/skate_na_rua_3d/personagem/'
sc = bpy.context.scene; vl = bpy.context.view_layer
arm = bpy.data.objects['Skatista']
corpo = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == arm]
skate = bpy.data.objects['Skate']
def sel(objs, ativo=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    vl.objects.active = ativo or objs[0]
# limpa restos
for o in list(bpy.data.objects):
    if o.get('controle_anim'): bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data_create(); arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for a in list(bpy.data.actions):
    if a.name.endswith('_skate'): bpy.data.actions.remove(a)
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
    b.matrix_basis = Matrix.Identity(4)
vl.update()
# altura original do modelo (1,83 m), escala uniforme
zmax = max((o.matrix_world @ Vector(c)).z for o in corpo for c in o.bound_box)
k = 1.83 / zmax
if abs(k - 1) > .005:
    sel([arm] + corpo, arm)
    bpy.ops.transform.resize(value=(k, k, k), center_override=(0, 0, 0))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vl.update()
P = 'mixamorig9:'
pb = {b.name[len(P):]: b for b in arm.pose.bones if b.name.startswith(P)}
db = {b.name[len(P):]: b for b in arm.data.bones if b.name.startswith(P)}
def R(n): return arm.matrix_world @ db[n].head_local      # posição de repouso
zs = [v.co.z for v in skate.data.vertices if abs(v.co.x) < .2]
DECK = max(zs)
HIP = R('Hips'); AL = R('LeftFoot'); AR = R('RightFoot'); TL = R('LeftToeBase'); TR = R('RightToeBase')
KL = R('LeftLeg'); KR = R('RightLeg')
AZ = (AL.z + AR.z) / 2                # altura do tornozelo em pé no chão
def vazio(nome):
    e = bpy.data.objects.new(nome, None); sc.collection.objects.link(e); e['controle_anim'] = 1
    e.empty_display_size = .05; return e
E = {n: vazio(n) for n in ['quadril', 'peL', 'peR', 'pontaL', 'pontaR', 'poloL', 'poloR',
                          'rotColuna', 'rotCabeca', 'rotBracoL', 'rotBracoR', 'rotAnteL', 'rotAnteR']}
def rotw(osso, alvo):
    c = pb[osso].constraints.new('COPY_ROTATION'); c.target = alvo; c.mix_mode = 'BEFORE'
    c.target_space = 'WORLD'; c.owner_space = 'WORLD'
c = pb['Hips'].constraints.new('COPY_LOCATION'); c.target = E['quadril']
ik = {}
for L in 'LR':
    lado = 'Left' if L == 'L' else 'Right'
    c = pb[lado + 'Leg'].constraints.new('IK'); c.target = E['pe' + L]; c.pole_target = E['polo' + L]; c.chain_count = 2
    ik[L] = c
    # pé travado na orientação original (reto no shape, apontando para a frente)
    fixo = bpy.data.objects.new('rotPe' + L, None); sc.collection.objects.link(fixo); fixo['controle_anim'] = 1
    fixo.matrix_world = arm.matrix_world @ db[lado + 'Foot'].matrix_local
    d = pb[lado + 'Foot'].constraints.new('COPY_ROTATION'); d.target = fixo; d.target_space = 'WORLD'; d.owner_space = 'WORLD'
# ---- pose de teste para achar o ângulo do polo (joelho para a frente, sem torcer) ----
def coloca(e, p): e.location = Vector(p)
coloca(E['quadril'], HIP + Vector((0, 0, -.15)))
for L, A, T, K in (('L', AL, TL, KL), ('R', AR, TR, KR)):
    coloca(E['pe' + L], A); coloca(E['ponta' + L], T); coloca(E['polo' + L], Vector((K.x, K.y - 1.0, K.z)))
melhor = {}
for L in 'LR':
    lado = 'Left' if L == 'L' else 'Right'
    res = []
    for ang in (-90, 0, 90, 180):
        ik[L].pole_angle = math.radians(ang); vl.update()
        joelho = arm.matrix_world @ pb[lado + 'Leg'].matrix.translation
        coxa = arm.matrix_world @ pb[lado + 'UpLeg'].matrix.translation
        res.append((joelho.y, ang))          # joelho mais para a frente (-Y) = certo
    melhor[L] = min(res)[1]; ik[L].pole_angle = math.radians(melhor[L])
print('polo', melhor)
# ---------------- poses ----------------
S = .21                                  # meia-base: pés perto dos trucks
ANG_ATUAL = {}
ANGS = {}
def pose(q=(0, 0, -.17), pe_l=None, pe_r=None, col=(12, 0, 12), cab=(0, 0, 40), bl=(0, 52, -15), br=(0, -52, 15), al=(0, 15, -30), ar=(0, -15, 30)):
    pe_l = pe_l or (S, 0, 0); pe_r = pe_r or (-S, 0, 0)
    coloca(E['quadril'], HIP + Vector((q[0], q[1], DECK + q[2])))
    for L, A, T, p in (('L', AL, TL, pe_l), ('R', AR, TR, pe_r)):
        alvo = Vector((p[0], A.y + p[1], AZ + DECK + p[2]))     # p[2] = altura em relação ao shape (-DECK = chão)
        coloca(E['pe' + L], alvo); coloca(E['ponta' + L], alvo + (T - A))
        coloca(E['polo' + L], Vector((p[0] * 1.3, -1.2, alvo.z + .45)))
    ANG_ATUAL.clear(); ANG_ATUAL.update({'Spine': col, 'Head': cab, 'LeftArm': bl, 'RightArm': br, 'LeftForeArm': al, 'RightForeArm': ar})
def chave(f):
    for e in E.values():
        e.keyframe_insert('location', frame=f); e.keyframe_insert('rotation_euler', frame=f)
    ANGS[f] = dict(ANG_ATUAL)
ORDEM = ['Spine', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm']
def gira(nome, ang):
    # gira o osso em volta da própria junta, nos eixos do mundo (X, depois Y, depois Z)
    b = pb[nome]; M = b.matrix.copy(); h = M.translation.copy()
    Rm = Euler([math.radians(x) for x in ang], 'XYZ').to_matrix().to_4x4()
    b.matrix = Matrix.Translation(h) @ Rm @ Matrix.Translation(-h) @ M
    vl.update()
def suave(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
clipes = {}
def clipe(nome, n, fn):
    for e in E.values():
        e.animation_data_clear()
    for i in range(n):
        t = i / (n - 1)
        fn(t); chave(i + 1)
    clipes[nome] = n
# andar: em cima do skate, balanço leve
def f_andar(t):
    s = math.sin(2 * math.pi * t)
    pose(q=(0, 0, -.17 + .012 * s), bl=(0, 52 + 4 * s, -15), br=(0, -52 - 4 * s, 15), cab=(0, 0, 38 + 4 * s))
clipe('andar', 49, f_andar)
# remar: pé de trás empurra o chão do lado dos dedos
def f_remar(t):
    if t < .55:
        u = t / .55; x = .1 - .55 * u; z = -DECK; y = -.22
    else:
        u = (t - .55) / .45; x = -.45 + .55 * u; z = -DECK + .12 * math.sin(math.pi * u); y = -.22
    s = math.sin(2 * math.pi * t)
    pose(q=(.08, -.02, -.24 - .02 * s), pe_l=(S, 0, 0), pe_r=(x, y, z), col=(14, 0, 0),
         bl=(0, 52 + 4 * s, -15), br=(0, -52 + 4 * s, 15), cab=(0, 0, 40))
clipe('remar', 27, f_remar)
# ollie: agacha, sobe encolhendo as pernas, aterrissa
def f_ollie(t):
    if t < .2: a = suave(t / .2); h = 0; q = -.17 - .1 * a
    elif t < .75:
        u = (t - .2) / .55; h = .14 * math.sin(math.pi * u); q = -.27 + .15 * math.sin(math.pi * min(1, u * 1.6))
    else:
        u = (t - .75) / .25; h = 0; q = -.17 - .08 * math.sin(math.pi * u)
    q = max(q, -.3)
    up = math.sin(math.pi * min(1., max(0., (t - .15) / .7)))
    pose(q=(0, 0, q + h * .4), pe_l=(S, 0, h), pe_r=(-S, 0, h), col=(12, 0, 10),
         bl=(0, 52 - 22 * up, -15), br=(0, -52 + 22 * up, 15), cab=(8, 0, 35))
clipe('ollie', 19, f_ollie)
# agachar: abaixa bem e segura
def f_agachar(t):
    a = suave(t / .4)
    pose(q=(0, .02 * a, -.17 - .25 * a), col=(12 + 16 * a, 0, 10), bl=(0, 52 + 18 * a, -15 - 15 * a), br=(0, -52 - 18 * a, 15 + 15 * a),
         al=(0, 15, -30 - 10 * a), ar=(0, -15, 30 + 10 * a), cab=(-12 * a, 0, 35))
clipe('agachar', 25, f_agachar)
# queda: braços para cima, corpo para trás
def f_queda(t):
    a = suave(t / .5)
    pose(q=(-.05 * a, .05 * a, -.17), col=(8 - 25 * a, 0, 10), bl=(0, 62 - 110 * a, -12), br=(0, -62 + 110 * a, 12),
         al=(0, 0, -10), ar=(0, 0, 10), cab=(-20 * a, 0, 30))
clipe('queda', 24, f_queda)
# ---------------- grava cada clipe nos ossos (bake) ----------------
feitos = {}
sel([arm])
for nome, n in clipes.items():
    for e in E.values(): e.animation_data_clear()
    {'andar': lambda: clipe('andar', 49, f_andar), 'remar': lambda: clipe('remar', 27, f_remar), 'ollie': lambda: clipe('ollie', 19, f_ollie),
     'agachar': lambda: clipe('agachar', 25, f_agachar), 'queda': lambda: clipe('queda', 24, f_queda)}[nome]()
    sel([arm]); bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    arm.animation_data.action = None
    bpy.ops.nla.bake(frame_start=1, frame_end=n, only_selected=False, visual_keying=True, clear_constraints=False, use_current_action=False, bake_types={'POSE'})
    act = arm.animation_data.action; act.name = nome + '_skate'; act.use_fake_user = True
    feitos[nome] = act
    bpy.ops.object.mode_set(mode='OBJECT')
    # tira as restrições para ler a pose gravada, aplica os giros e grava por cima
    guard = {b.name: [(c.type, c) for c in b.constraints] for b in arm.pose.bones}
    for b in arm.pose.bones:
        for c in b.constraints: c.mute = True
    # cálculo direto: o quadril não gira (só anda), então cada osso de cima = giro dos pais × repouso
    def Rd(ang): return Euler([math.radians(x) for x in ang], 'XYZ').to_matrix()
    def rest(n): return db[n].matrix_local.to_3x3()
    for f in range(1, n + 1):
        A = ANGS[f]
        Rs = Rd(A['Spine']); Rh = Rd(A['Head'])
        RaL = Rd(A['LeftArm']); RaR = Rd(A['RightArm']); RfL = Rd(A['LeftForeArm']); RfR = Rd(A['RightForeArm'])
        I = Matrix.Identity(3)
        alvos = {'Spine': (I, Rs), 'Head': (Rs, Rh), 'LeftArm': (Rs, RaL), 'RightArm': (Rs, RaR),
                 'LeftForeArm': (RaL @ Rs, RfL), 'RightForeArm': (RaR @ Rs, RfR)}
        for osso, (Dp, Rb) in alvos.items():
            Rr = rest(osso)
            base = (Dp @ Rr).inverted() @ Rb @ Dp @ Rr
            b = pb[osso]; b.rotation_mode = 'QUATERNION'
            b.rotation_quaternion = base.to_quaternion()
            b.keyframe_insert('rotation_quaternion', frame=f)
    for b in arm.pose.bones:
        for c in b.constraints: c.mute = False
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
    b.matrix_basis = Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.get('controle_anim'): bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data.action = None
for nome in ['andar', 'remar', 'ollie', 'agachar', 'queda']:
    tr = arm.animation_data.nla_tracks.new(); tr.name = nome
    st = tr.strips.new(nome, 1, feitos[nome]); st.name = nome
for a in list(bpy.data.actions):
    if a.users == 0 and not a.use_fake_user: bpy.data.actions.remove(a)
# exporta
sel([arm] + corpo, arm)
bpy.ops.export_scene.gltf(filepath=BASE + 'skatista.glb', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS')
sel([skate])
bpy.ops.export_scene.gltf(filepath=BASE + 'prancha.glb', use_selection=True, export_animations=False)
print('ok DECK', DECK, 'escala', k)
