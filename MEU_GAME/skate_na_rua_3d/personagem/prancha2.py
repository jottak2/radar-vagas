"""Skate realista em metros: shape 8" (0,80 x 0,205 m) com côncavo e rabetas, lixa preta, shape de madeira
com estampa vermelha embaixo, trucks de alumínio, rodas brancas de 53 mm. Origem no chão, no centro."""
import bpy, bmesh, math, sys
from mathutils import Vector
OUT = sys.argv[-1] if sys.argv[-1].endswith('.glb') else '/home/claude/char/prancha.glb'
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(n, c, r, m=0.):
    M = bpy.data.materials.get(n) or bpy.data.materials.new(n); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; return M

def objeto(nome, bm, m, liso=True):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = liso
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o

def construir(pai=None):
    L, W, T = .80, .205, .012
    LIXA = mat('lixa', (.02, .02, .022), .95); MAD = mat('madeira', (.62, .45, .28), .6); EST = mat('estampa', (.7, .06, .04), .45)
    ALU = mat('aluminio_truck', (.7, .71, .72), .3, .9); RODA = mat('roda', (.92, .9, .84), .45); ROL = mat('rolamento', (.2, .2, .22), .3, .8)
    BAIXO = .1 - .012   # altura da face de baixo do shape no meio
    def deck(z0, esp, m, nome, enc=1.0):
        bm = bmesh.new(); nx, ny = 40, 10
        vs = {}
        for i in range(nx + 1):
            for j in range(ny + 1):
                u = i / nx - .5; v = j / ny - .5
                x = u * L * enc; y = v * W * enc
                # ponta arredondada
                ex = abs(x) - (L / 2 - W / 2)
                if ex > 0: y *= math.sqrt(max(0, 1 - (ex / (W / 2)) ** 2)) ** .8
                z = z0 + 0.008 * (2 * abs(v)) ** 2                         # côncavo
                kx = abs(x) - .29
                if kx > 0: z += math.tan(math.radians(19)) * kx             # rabeta e bico
                vs[i, j] = bm.verts.new((x, y, z))
        for i in range(nx):
            for j in range(ny):
                bm.faces.new([vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]])
        o = objeto(nome, bm, m)
        s = o.modifiers.new('e', 'SOLIDIFY'); s.thickness = esp; s.offset = -1
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='e')
        if pai: o.parent = pai
        return o
    deck(BAIXO + T, T, MAD, 'shape')
    deck(BAIXO + T + .0008, .0008, LIXA, 'lixa', .995)
    deck(BAIXO - .0004, .0006, EST, 'estampa', .9)
    for sx in (-1, 1):
        x = sx * .215
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)        # base do truck
        for v in bm.verts: v.co = Vector((x + v.co.x * .06, v.co.y * .055, BAIXO - .008 + v.co.z * .016))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.005, segments=2, affect='EDGES'); o = objeto('truck_base', bm, ALU)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=.018, radius2=.014, depth=.04)
        for v in bm.verts: v.co = Vector((x + v.co.x, v.co.y, BAIXO - .035 + v.co.z))
        objeto('truck_corpo', bm, ALU)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=.007, radius2=.007, depth=.2)   # eixo
        for v in bm.verts: v.co = Vector((x + v.co.x, v.co.z, .0265 + v.co.y))
        objeto('eixo', bm, ALU)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)        # suspensão (hanger)
        for v in bm.verts: v.co = Vector((x + v.co.x * .03, v.co.y * .14, .035 + v.co.z * .025))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.008, segments=3, affect='EDGES'); objeto('hanger', bm, ALU)
        for sy in (-1, 1):
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=.0265, radius2=.0265, depth=.032)
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_boundary or True], offset=.006, segments=3, affect='EDGES')
            for v in bm.verts: v.co = Vector((x + v.co.x, sy * .085 + v.co.z, .0265 + v.co.y))
            objeto('roda', bm, RODA)

if __name__ == '__main__':
    construir()
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_yup=True)
    print('ok prancha')
