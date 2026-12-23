"""Capa do cavaleiro: cena cinematográfica + corrente lançada na tela.
Roda dentro do Blender do Jotta (exec(open(...).read())) ou no bpy local (PASTA trocada)."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Quaternion, Matrix, Euler

PASTA = globals().get('PASTA', r'E:\PASTA DO JOTTA\VAGAS+Linkedin\capa_cavaleiro')
F_FIM = 112
random.seed(11)

if bpy.app.background and not globals().get('NO_BLENDER_DO_JOTTA'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
else:  # Blender aberto: limpa a cena sem mexer nas preferências (mantém o MCP ligado)
    for col in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras,
                bpy.data.worlds, bpy.data.images, bpy.data.textures, bpy.data.particles, bpy.data.actions, bpy.data.curves):
        for it in list(col): col.remove(it)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, F_FIM
sc.render.fps = 24

def nmat(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']

# ---------------- cavaleiro ----------------
bpy.ops.import_scene.gltf(filepath=os.path.join(PASTA, 'cavaleiro_vermelho.glb'))
cav = bpy.data.objects['cavaleiro']; peso = bpy.data.objects['peso']
for o in (cav, peso):
    o.parent = None
cav.location = (0, 0, .95)
mb = cav.data.materials[0]; nt = mb.node_tree
bsdf = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
tex = [n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image.colorspace_settings.name == 'sRGB'][0]
# brilho nas chamas vermelhas: R bem acima de G/B vira emissão
sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex.outputs['Color'], sep.inputs['Color'])
mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
nt.links.new(sep.outputs['Green'], mx.inputs[0]); nt.links.new(sep.outputs['Blue'], mx.inputs[1])
sub = nt.nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'
nt.links.new(sep.outputs['Red'], sub.inputs[0]); nt.links.new(mx.outputs[0], sub.inputs[1])
mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .25; mr.inputs['From Max'].default_value = .7
mr.inputs['To Min'].default_value = 0; mr.inputs['To Max'].default_value = 1.6
nt.links.new(sub.outputs[0], mr.inputs['Value'])
nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
nt.links.new(mr.outputs['Result'], bsdf.inputs['Emission Strength'])
bsdf.inputs['Roughness'].default_value = .45

MAO = Vector((-.527, -.193, .215 + .95))
PESO0 = Vector((-.53, -.192, -.6 + .95))
peso.location = PESO0
peso.rotation_mode = 'QUATERNION'

# ---------------- corrente nova (elos) ----------------
mc, ntc, bc = nmat('ferro')
bc.inputs['Base Color'].default_value = (.035, .03, .03, 1); bc.inputs['Metallic'].default_value = 1.
bc.inputs['Roughness'].default_value = .32
bc.inputs['Emission Color'].default_value = (1, .08, .03, 1); bc.inputs['Emission Strength'].default_value = 0.
ELO = .052   # passo entre elos
bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.0075, major_segments=20, minor_segments=8)
elo_base = bpy.context.active_object; elo_base.name = 'elo_base'
for v in elo_base.data.vertices: v.co.y *= 1.55
elo_base.data.materials.append(mc)
for p in elo_base.data.polygons: p.use_smooth = True
me_elo = elo_base.data; bpy.data.objects.remove(elo_base)
N_ELOS = 82
elos = []
for i in range(N_ELOS):
    e = bpy.data.objects.new(f'elo_{i:02d}', me_elo); sc.collection.objects.link(e); e.rotation_mode = 'QUATERNION'; elos.append(e)

# ---------------- trajetória da ponta (o peso) ----------------
CAM_F = Vector((-.66, -3.18, .76)); MIRA_F = Vector((-.45, -1.2, 1.0))
VF = (MIRA_F - CAM_F).normalized()
RF = VF.cross(Vector((0, 0, 1))).normalized(); UF = RF.cross(VF)
CAM_IMPACTO = CAM_F + VF * .5 + RF * .0 + UF * -.04
def catmull(p0, p1, p2, p3, u):
    return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)

CHAVES = [  # (frame, posição do topo do peso)
    (1, PESO0), (36, PESO0 + Vector((.02, .01, 0))),
    (44, Vector((-.78, .02, .62))), (51, Vector((-1.0, .5, 1.3))), (57, Vector((-.72, .62, 2.0))),
    (62, Vector((-.28, .3, 2.32))), (68, Vector((-.08, -.35, 2.1))), (77, Vector((-.32, -1.25, 1.6))),
    (88, Vector((-.55, -2.25, 1.05))), (99, CAM_IMPACTO + VF * .12), (104, CAM_IMPACTO),
    (F_FIM, CAM_IMPACTO),
]
def ponta(f):
    if f <= 36:
        return PESO0 + Vector((.025 * math.sin(f * .22), .012 * math.sin(f * .17 + 1), 0))
    for k in range(len(CHAVES) - 1):
        (fa, a), (fb, b) = CHAVES[k], CHAVES[k + 1]
        if fa <= f <= fb:
            u = (f - fa) / (fb - fa)
            p0 = CHAVES[max(k - 1, 0)][1]; p3 = CHAVES[min(k + 2, len(CHAVES) - 1)][1]
            return catmull(p0, a, b, p3, u)
    return CHAVES[-1][1]

def corrente_em(f):
    """pontos da corrente da MÃO até a PONTA, seguindo o rastro da ponta (efeito chicote)"""
    T = ponta(f)
    dist = (T - MAO).length
    L = max(.85, dist * 1.06)
    # rastro: posições passadas da ponta (mais recente primeiro)
    rastro = [T]; t = f
    while t > 1 and len(rastro) < 4000:
        t -= .1; rastro.append(ponta(t))
    pts = []; s = 0.; j = 0
    alvo_s = [i * ELO for i in range(int(L / ELO) + 1)]
    acum = [0.]
    for k in range(1, len(rastro)): acum.append(acum[-1] + (rastro[k] - rastro[k - 1]).length)
    for si in alvo_s:
        while j < len(acum) - 1 and acum[j + 1] < si: j += 1
        if j >= len(acum) - 1: q = rastro[-1]
        else:
            u = (si - acum[j]) / max(1e-6, acum[j + 1] - acum[j]); q = rastro[j].lerp(rastro[j + 1], u)
        # perto da mão, puxa para a reta até a mão
        u = si / L
        reta = T.lerp(MAO, u)
        w = min(1., max(0., (u - .35) / .65)) ** 1.5
        if f <= 36: w = 1.
        q = q.lerp(reta, w)
        if f <= 36:   # pendurada: leve barriga
            q = q + Vector((0, 0, 0))
        pts.append(q)
    pts[-1] = MAO.copy()
    return pts

def quat_dir(d, roll):
    q = Vector((0, 1, 0)).rotation_difference(d.normalized())
    return q @ Quaternion(Vector((0, 1, 0)), roll)

for f in range(1, F_FIM + 1):
    sc.frame_set(f)
    pts = corrente_em(f)
    n = len(pts) - 1
    for i, e in enumerate(elos):
        if i < n:
            a, b = pts[i], pts[i + 1]
            e.location = (a + b) / 2
            e.rotation_quaternion = quat_dir(b - a, (math.pi / 2) * (i % 2))
            e.scale = (1, 1, 1)
        else:
            e.location = MAO; e.scale = (0, 0, 0)
        e.keyframe_insert('location'); e.keyframe_insert('rotation_quaternion'); e.keyframe_insert('scale')
    d = (pts[0] - pts[1]).normalized() if n >= 1 else Vector((0, 0, -1))
    peso.location = pts[0]
    if f >= 97:
        k = min(1., (f - 97) / 3); d = d.lerp(-VF, k).normalized()
    peso.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(d)
    peso.keyframe_insert('location'); peso.keyframe_insert('rotation_quaternion')
# brilho da corrente durante o lançamento
for f, v in [(1, 0.), (40, 0.), (60, 1.2), (95, 2.4), (F_FIM, 2.4)]:
    bc.inputs['Emission Strength'].default_value = v; bc.inputs['Emission Strength'].keyframe_insert('default_value', frame=f)

# ---------------- chão rachado com brasa ----------------
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 10, 0))
chao = bpy.context.active_object; chao.name = 'chao'
sb = chao.modifiers.new('sub', 'SUBSURF'); sb.subdivision_type = 'SIMPLE'; sb.levels = sb.render_levels = 6
tx = bpy.data.textures.new('rocha', 'CLOUDS'); tx.noise_scale = 1.4
dp = chao.modifiers.new('desloca', 'DISPLACE'); dp.texture = tx; dp.strength = .22; dp.mid_level = .5
m, nt, b = nmat('chao')
co = nt.nodes.new('ShaderNodeTexCoord')
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 8
nt.links.new(co.outputs['Object'], nz.inputs['Vector'])
cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.012, .01, .01, 1); cr.color_ramp.elements[1].color = (.045, .035, .032, 1)
nt.links.new(nz.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 1.6
nt.links.new(co.outputs['Object'], vo.inputs['Vector'])
fis = nt.nodes.new('ShaderNodeMapRange'); fis.inputs['From Min'].default_value = 0; fis.inputs['From Max'].default_value = .012
fis.inputs['To Min'].default_value = 1; fis.inputs['To Max'].default_value = 0
nt.links.new(vo.outputs['Distance'], fis.inputs['Value'])
msk = nt.nodes.new('ShaderNodeTexNoise'); msk.inputs['Scale'].default_value = .35
nt.links.new(co.outputs['Object'], msk.inputs['Vector'])
mm = nt.nodes.new('ShaderNodeMapRange'); mm.inputs['From Min'].default_value = .56; mm.inputs['From Max'].default_value = .64
nt.links.new(msk.outputs['Fac'], mm.inputs['Value'])
mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'
nt.links.new(fis.outputs['Result'], mu.inputs[0]); nt.links.new(mm.outputs['Result'], mu.inputs[1])
mu2 = nt.nodes.new('ShaderNodeMath'); mu2.operation = 'MULTIPLY'; mu2.inputs[1].default_value = 9
nt.links.new(mu.outputs[0], mu2.inputs[0])
b.inputs['Emission Color'].default_value = (1, .12, .03, 1)
nt.links.new(mu2.outputs[0], b.inputs['Emission Strength'])
b.inputs['Roughness'].default_value = .85
bm_ = nt.nodes.new('ShaderNodeBump'); bm_.inputs['Strength'].default_value = .5
nt.links.new(nz.outputs['Fac'], bm_.inputs['Height']); nt.links.new(bm_.outputs['Normal'], b.inputs['Normal'])
chao.data.materials.append(m)

# ---------------- ruínas e pedras ----------------
mp, ntp, bp = nmat('pedra')
bp.inputs['Base Color'].default_value = (.05, .042, .04, 1); bp.inputs['Roughness'].default_value = .9
nzp = ntp.nodes.new('ShaderNodeTexNoise'); nzp.inputs['Scale'].default_value = 9; nzp.inputs['Detail'].default_value = 10
bmp = ntp.nodes.new('ShaderNodeBump'); bmp.inputs['Strength'].default_value = .8
ntp.links.new(nzp.outputs['Fac'], bmp.inputs['Height']); ntp.links.new(bmp.outputs['Normal'], bp.inputs['Normal'])
txp = bpy.data.textures.new('pedra', 'VORONOI'); txp.noise_scale = .35

def pilar(x, y, h, inc, r=.32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=h, location=(x, y, h / 2))
    o = bpy.context.active_object; o.rotation_euler = (math.radians(inc[0]), math.radians(inc[1]), random.random() * 6)
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 3
    d = o.modifiers.new('d', 'DISPLACE'); d.texture = txp; d.strength = .12
    o.data.materials.append(mp)
    for p_ in o.data.polygons: p_.use_smooth = True
    return o

for x, y, h, inc in [(-2.9, 2.2, 3.4, (0, 4)), (3.1, 2.6, 2.2, (6, -3)), (-4.6, 6.5, 4.5, (0, 0)), (5.2, 7.5, 3.8, (0, 8)),
                     (1.8, 9.5, 5.0, (0, -2)), (-1.6, 12., 3., (12, 0))]:
    pilar(x, y, h, inc)
# arco caído atrás
bpy.ops.mesh.primitive_torus_add(major_radius=2.6, minor_radius=.34, major_segments=48, minor_segments=10, location=(.4, 5.5, 0))
arco = bpy.context.active_object; arco.rotation_euler = (math.radians(90), math.radians(-8), math.radians(4))
d = arco.modifiers.new('d', 'DISPLACE'); d.texture = txp; d.strength = .2; arco.data.materials.append(mp)
for i in range(38):
    a = random.uniform(0, 6.28); r = random.uniform(1.6, 9)
    x, y = math.cos(a) * r, abs(math.sin(a)) * r * 1.2 - .4
    if abs(x) < 1.2 and y < 1.5: continue
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.08, .45), location=(x, y, 0))
    p = bpy.context.active_object; p.scale = (1, random.uniform(.7, 1.3), random.uniform(.4, .8))
    p.rotation_euler = (random.random(), random.random(), random.random())
    dd = p.modifiers.new('d', 'DISPLACE'); dd.texture = txp; dd.strength = .25; p.data.materials.append(mp)
    for p_ in p.data.polygons: p_.use_smooth = True

# montanhas em silhueta
def serra(y, alt, cor, sem):
    random.seed(sem); n = 160; bm = bmesh.new(); base = []; topo = []
    for i in range(n):
        x = -60 + 120 * i / (n - 1)
        h = alt * (.55 + .25 * math.sin(x * .13 + sem) + .15 * math.sin(x * .41 + 2 * sem) + .08 * math.sin(x * 1.3)) + random.uniform(0, alt * .06)
        base.append(bm.verts.new((x, y, -1))); topo.append(bm.verts.new((x, y, h)))
    for i in range(n - 1): bm.faces.new([base[i], base[i + 1], topo[i + 1], topo[i]])
    me = bpy.data.meshes.new('serra'); bm.to_mesh(me); o = bpy.data.objects.new('serra', me); sc.collection.objects.link(o)
    m, nt, b = nmat('serra'); b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = 1
    o.data.materials.append(m)
serra(32, 9, (.02, .012, .012), 1); serra(55, 16, (.035, .015, .014), 4)

# lua vermelha
_c0 = Vector((-.95, -3.9, .5)); _d = (Vector((.35, 0, 1.95)) - _c0).normalized(); _lua = _c0 + _d * (74 / _d.y)
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=9, fill_type='NGON', location=_lua)
lua = bpy.context.active_object; lua.name = 'lua'; lua.rotation_euler = (math.radians(90), 0, 0)
m, nt, b = nmat('lua'); nzl = nt.nodes.new('ShaderNodeTexNoise'); nzl.inputs['Scale'].default_value = 4; nzl.inputs['Detail'].default_value = 6
crl = nt.nodes.new('ShaderNodeValToRGB'); crl.color_ramp.elements[0].color = (.35, .02, .01, 1); crl.color_ramp.elements[1].color = (.9, .12, .05, 1)
nt.links.new(nzl.outputs['Fac'], crl.inputs['Fac']); nt.links.new(crl.outputs['Color'], b.inputs['Emission Color'])
b.inputs['Emission Strength'].default_value = 1.6; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
lua.data.materials.append(m)

# ---------------- brasas subindo ----------------
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.009, location=(0, 0, -20))
brasa = bpy.context.active_object; brasa.name = 'brasa'
m, nt, b = nmat('brasa'); b.inputs['Emission Color'].default_value = (1, .22, .05, 1); b.inputs['Emission Strength'].default_value = 9
b.inputs['Base Color'].default_value = (1, .2, .05, 1); brasa.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.5, .05))
em = bpy.context.active_object; em.name = 'emissor_brasas'; em.scale = (9, 7, 1)
ps = em.modifiers.new('brasas', 'PARTICLE_SYSTEM').particle_system.settings
ps.count = 1100; ps.frame_start = -260; ps.frame_end = F_FIM; ps.lifetime = 260; ps.lifetime_random = .5
ps.normal_factor = .25; ps.factor_random = .1
ps.effector_weights.gravity = -.035; ps.brownian_factor = .25
ps.render_type = 'OBJECT'; ps.instance_object = brasa; ps.particle_size = 1; ps.size_random = .7
em.show_instancer_for_render = False
ps.use_rotations = False
random.seed(11)

# ---------------- céu, neblina, luzes ----------------
w = bpy.data.worlds.new('ceu'); sc.world = w; w.use_nodes = True; nt = w.node_tree
bg = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord'); sxyz = nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(tc.outputs['Generated'], sxyz.inputs['Vector'])
crw = nt.nodes.new('ShaderNodeValToRGB')
crw.color_ramp.elements[0].position = .48; crw.color_ramp.elements[0].color = (.018, .003, .002, 1)
crw.color_ramp.elements[1].position = .75; crw.color_ramp.elements[1].color = (.004, .002, .002, 1)
nt.links.new(sxyz.outputs['Z'], crw.inputs['Fac']); nt.links.new(crw.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 1.
vol = nt.nodes.new('ShaderNodeVolumePrincipled')
vol.inputs['Color'].default_value = (1, .32, .26, 1); vol.inputs['Density'].default_value = .0013; vol.inputs['Anisotropy'].default_value = .55
nt.links.new(vol.outputs['Volume'], nt.nodes['World Output'].inputs['Volume'])

def luz(nome, tipo, loc, mira, energia, cor, tam=1.):
    ld = bpy.data.lights.new(nome, tipo); ld.energy = energia; ld.color = cor
    if tipo == 'AREA': ld.size = tam
    o = bpy.data.objects.new(nome, ld); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
luz('lua_sol', 'SUN', (6, 40, 14), (0, 0, 1), .3, (1, .3, .2))
luz('recorte', 'AREA', (1.6, 2.6, 3.2), (-.2, 0, 1.3), 900, (1, .15, .08), 2.5)
luz('recorte2', 'AREA', (-2.4, 2., 2.4), (-.2, 0, 1.2), 600, (1, .25, .12), 2)
luz('chave', 'AREA', (-2.8, -3.4, 2.6), (-.2, 0, 1.2), 160, (1, .88, .8), 3)
luz('chao_brasa', 'AREA', (0, -1.2, .05), (0, -1.2, 3), 120, (1, .2, .06), 4)
lp = bpy.data.lights.new('luz_peso', 'POINT'); lp.color = (1, .15, .05); lp.shadow_soft_size = .05
lpo = bpy.data.objects.new('luz_peso', lp); sc.collection.objects.link(lpo); lpo.parent = peso; lpo.location = (0, 0, -.12)
for f, v in [(1, 2.), (40, 2.), (60, 25.), (96, 60.), (F_FIM, 60.)]:
    lp.energy = v; lp.keyframe_insert('energy', frame=f)

# ---------------- câmera ----------------
cd = bpy.data.cameras.new('cam'); cd.lens = 36; cd.sensor_width = 36
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.8
foco = bpy.data.objects.new('foco', None); sc.collection.objects.link(foco); cd.dof.focus_object = foco
CAMS = [(1, (-.95, -3.9, .5), (-.1, 0, 1.08)), (40, (-.9, -3.55, .55), (-.12, 0, 1.12)),
        (60, (-.9, -3.6, .58), (-.2, 0, 1.25)), (90, (-.72, -3.3, .7), (-.4, -.9, 1.1)),
        (100, tuple(CAM_F), tuple(MIRA_F)), (F_FIM, tuple(CAM_F), tuple(MIRA_F))]
for f, p, a in CAMS:
    cam.location = p; cam.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
# foco: no cavaleiro e depois acompanha o peso
for f in range(1, F_FIM + 1, 3):
    T = ponta(f); alvo = Vector((-.25, 0, 1.15)) if f < 70 else (T - VF * .16 if f >= 97 else T)
    foco.location = alvo; foco.keyframe_insert('location', frame=f)
# tremida no impacto
for f in range(99, F_FIM + 1):
    k = max(0., 1 - (f - 99) / 9) * .04
    cam.location = Vector(CAMS[-1][1]) + Vector((random.uniform(-k, k), 0, random.uniform(-k, k)))
    cam.keyframe_insert('location', frame=f)

# ---------------- render ----------------
sc.render.engine = 'BLENDER_EEVEE'
ee = sc.eevee
for k, v in [('taa_render_samples', 48), ('use_volumetric_shadows', True), ('volumetric_end', 90.), ('volumetric_tile_size', '4'), ('volumetric_samples', 96), ('volumetric_sample_distribution', .9),
             ('use_shadows', True), ('use_raytracing', True)]:
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .35
sc.render.resolution_x = 1600; sc.render.resolution_y = 900; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
sc.render.filepath = os.path.join(PASTA, 'frames', 'f_')
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PASTA, 'capa_cavaleiro.blend'))
print('cena pronta')

# ponto de impacto na tela (para a rachadura do site)
from bpy_extras.object_utils import world_to_camera_view
sc.frame_set(F_FIM)
pw = peso.matrix_world
ponta_peso = pw @ min((v.co for v in peso.data.vertices), key=lambda c: c.z)
ip = world_to_camera_view(sc, cam, ponta_peso)
IMPACTO = (round(ip.x, 3), round(1 - ip.y, 3))
print('IMPACTO', IMPACTO)
with open(os.path.join(PASTA, 'impacto.txt'), 'w') as fh: fh.write(f'{IMPACTO[0]} {IMPACTO[1]}\n')
sc.frame_set(1)
