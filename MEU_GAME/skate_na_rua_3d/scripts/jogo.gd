# Skate na rua 3D — São Paulo, fim de tarde.
# O skatista fica parado em x = 0 e o mundo anda para trás (a perspectiva cuida da paralaxe).
# Física dos tombos com Jolt; câmera na mão e vento com FastNoiseLite.
extends Node3D

const ESC_SK := 1.0            # o skatista novo já vem em metros (~1,75 m)
const PIV_Y := 0.06            # altura do eixo do kickflip (meio da prancha)
const G := 15.0                 # gravidade do pulo (m/s²)
const M_POR_UNID := 1.0         # 1 unidade = 1 metro
const ANDAR := 6.0              # velocidade inicial (m/s)
const MAX_V := 15.0
const Z_PISTA := 1.6            # faixa onde o skatista anda (asfalto)
const Z_MURO := -1.35
const Z_TRILHO := -9.0
const LARG_MURO := 48.0         # textura do muro: 16 vãos de 3 m

# clipes dentro da animação única exportada do Blender (24 qps)
var clipe_atual := ""

enum Estado {MENU, JOGANDO, PAUSA, MORTO, NOME, FIM, RECORDES}
var estado := Estado.MENU
var est_ant := Estado.MENU

var vel := ANDAR
var dist := 0.0
var rolagem := 0.0
var py := 0.0
var vy := 0.0
var no_chao := true
var segura := false
var t_segura := 0.0
var abaixado := false
var t_ar := 0.0
var t := 0.0
var prox := 25.0
var ult_bip := 0
var tremor := 0.0
var obst: Array = []
var morto := {}

var ruido := FastNoiseLite.new()
var cam: Camera3D
var sol: DirectionalLight3D
var amb: WorldEnvironment
var sk: Node3D
var sk_anim: AnimationPlayer
var prancha: Node3D
var faixas: Array = []          # [nó, largura] que andam em laço
var mat_rua: Array = []         # materiais com UV rolando junto
var trem: Node3D
var trem_x := -999.0
var trem_t := 18.0
var trem_som: AudioStreamPlayer3D
var juntas_passadas := {}
var sons := {}
var som_rodas: AudioStreamPlayer
var mudo := false
var poeira: GPUParticles3D
var folhas: GPUParticles3D
var cena_obst: Node3D
var cena_pombo: PackedScene
var recordes: Array = []
var ui: CanvasLayer
var hud_d: Label
var hud_r: Label
var painel: PanelContainer
var painel_vb: VBoxContainer
var toque_j := false
var toque_d := false
var pombo_teste := false

func _ready() -> void:
	randomize()
	ruido.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	ruido.frequency = 1.0
	_ambiente()
	_cenario()
	_skatista()
	_trem()
	_particulas()
	_sons()
	_ui()
	_ler_recordes()
	_tela(Estado.MENU)
	if OS.has_feature("web"):
		var q = str(JavaScriptBridge.eval("location.search", true))
		if q.contains("trem"): trem_t = 29.0      # para testar: o trem já vem chegando
		if q.contains("pombo"): pombo_teste = true
		if q.contains("tombo"): tombo_teste = true   # para testar: o primeiro obstáculo vem logo
		if q.contains("telarecorde"): dist = 37.0; (func(): _tela(Estado.NOME)).call_deferred()   # para testar a tela de salvar

# ---------------------------------------------------------------- luz e céu
func _ambiente() -> void:
	var sky_mat := PanoramaSkyMaterial.new()
	sky_mat.panorama = load("res://assets/ph/ceu.hdr")
	sky_mat.energy_multiplier = 0.9
	var sky := Sky.new(); sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.8
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.0
	env.glow_enabled = true
	env.glow_intensity = 0.45
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 1.1
	env.fog_enabled = true
	env.fog_light_color = Color(0.78, 0.66, 0.66)
	env.fog_density = 0.0022
	env.fog_sky_affect = 0.25
	env.fog_sun_scatter = 0.35
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.06
	env.adjustment_saturation = 1.06
	amb = WorldEnvironment.new(); amb.environment = env; add_child(amb)
	sol = DirectionalLight3D.new()
	sol.light_color = Color(1.0, 0.78, 0.58)
	sol.light_energy = 1.75
	sol.shadow_enabled = true
	sol.shadow_blur = 1.6
	sol.directional_shadow_max_distance = 70.0
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sol.rotation_degrees = Vector3(-14, 58, 0)   # sol baixo vindo da direita, por trás da câmera
	add_child(sol)
	var cont := DirectionalLight3D.new()           # contraluz frio do céu
	cont.light_color = Color(0.5, 0.6, 1.0); cont.light_energy = 0.45
	cont.rotation_degrees = Vector3(-30, -140, 0); add_child(cont)
	cam = Camera3D.new()
	cam.fov = 40.0
	cam.near = 0.1; cam.far = 900.0
	add_child(cam)
	cam.position = Vector3(2.8, 1.75, 10.0)
	cam.look_at(Vector3(2.8, 1.25, 0.0))

# ---------------------------------------------------------------- materiais
func _tex(n: String) -> Texture2D:
	return load("res://assets/tex/%s.png" % n)

func _pbr(nome: String, tint := Color.WHITE, uv := Vector3.ONE, triplanar := false) -> StandardMaterial3D:
	# texturas fotográficas (Poly Haven, CC0): cor, relevo, rugosidade e oclusão
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/ph/tex/%s_diff.jpg" % nome); m.albedo_color = tint
	m.normal_enabled = true; m.normal_texture = load("res://assets/ph/tex/%s_nor.jpg" % nome)
	m.roughness_texture = load("res://assets/ph/tex/%s_rough.jpg" % nome); m.roughness = 1.0
	m.ao_enabled = true; m.ao_texture = load("res://assets/ph/tex/%s_ao.jpg" % nome); m.ao_light_affect = 0.6
	m.uv1_scale = uv; m.uv1_triplanar = triplanar
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

func _mat(albedo: String, normal: String, tint := Color.WHITE, uv := Vector3.ONE, triplanar := false, rough := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = _tex(albedo)
	m.albedo_color = tint
	if normal != "":
		m.normal_enabled = true; m.normal_texture = _tex(normal); m.normal_scale = 1.0
	m.roughness = rough
	m.uv1_scale = uv
	m.uv1_triplanar = triplanar
	m.uv1_world_triplanar = false
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

var _cache_mat := {}
func _mat_favela(orig: Material) -> Material:
	# o glTF traz os materiais pelo nome; aqui viram materiais com textura de tijolo/reboco em projeção triplanar
	if orig == null: return orig
	var n := orig.resource_name
	if _cache_mat.has(n): return _cache_mat[n]
	var cor := Color.WHITE
	if orig is BaseMaterial3D: cor = (orig as BaseMaterial3D).albedo_color
	var m: Material = orig
	if n.begins_with("tijolo") or n == "tij_reb":
		var tint := Color(1, 1, 1) if n != "tijolo2" else Color(0.9, 0.95, 1.0)
		m = _pbr("tijolo", tint, Vector3(0.45, 0.45, 0.45), true)
	elif n in ["reboco", "reboco2", "azul", "rosa", "amarelo", "verde", "laje", "laranja", "lilas"]:
		var base := {"reboco": Color(0.95, 0.9, 0.82), "reboco2": Color(0.8, 0.8, 0.78), "azul": Color(0.55, 0.74, 0.9), "rosa": Color(0.98, 0.7, 0.66), "amarelo": Color(1.0, 0.84, 0.55), "verde": Color(0.66, 0.84, 0.66), "laje": Color(0.85, 0.84, 0.82), "laranja": Color(1.0, 0.7, 0.5), "lilas": Color(0.8, 0.72, 0.9)}
		m = _pbr("concreto" if n == "laje" else "reboco", base[n], Vector3(0.4, 0.4, 0.4), true)
	elif n == "telha":
		m = _mat("telha_albedo", "telha_normal", Color(0.9, 0.9, 0.9), Vector3(0.5, 0.5, 0.5), true, 0.7)
	elif orig is BaseMaterial3D:
		var b := (orig as BaseMaterial3D).duplicate() as BaseMaterial3D
		if n.begins_with("luz") or n.begins_with("cortina"):
			b.emission_enabled = true; b.emission = cor; b.emission_energy_multiplier = 0.9
		if n == "vidro":   # vidro de verdade: liso, reflete o céu do pôr do sol
			b.roughness = 0.03; b.metallic = 0.6; b.albedo_color = Color(0.1, 0.14, 0.22); b.metallic_specular = 0.9
		if n == "aluminio" or n == "ac":
			b.metallic = 0.5 if n == "aluminio" else 0.1; b.roughness = 0.3
		if n.begins_with("arvore"):
			b.albedo_color = cor * 0.8
		m = b
	_cache_mat[n] = m
	return m

func _aplica_mats(no: Node) -> void:
	for c in no.get_children():
		if c is MeshInstance3D:
			var mi := c as MeshInstance3D
			for s in mi.mesh.get_surface_count():
				mi.set_surface_override_material(s, _mat_favela(mi.mesh.surface_get_material(s)))
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		_aplica_mats(c)

# ---------------------------------------------------------------- cenário
func _caixa(tam: Vector3, pos: Vector3, m: Material, pai: Node3D) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = tam; mi.mesh = bm
	mi.material_override = m; mi.position = pos; pai.add_child(mi); return mi

func _faixa(no: Node3D, largura: float) -> void:
	add_child(no); faixas.append([no, largura])

func _cenario() -> void:
	# asfalto (plano grande com UV rolando) e calçada
	var asf := _pbr("asfalto", Color(0.9, 0.9, 0.9), Vector3(80.0 / 3.0, 14.0 / 3.0, 1))
	var pm := PlaneMesh.new(); pm.size = Vector2(80, 14)
	var chao := MeshInstance3D.new(); chao.mesh = pm; chao.material_override = asf; chao.position = Vector3(10, 0, 6.0); add_child(chao)
	mat_rua.append([asf, 3.0])
	var calc := _pbr("calcada", Color.WHITE, Vector3(80.0 / 2.0, 1.1 / 2.0, 1))
	var cm := PlaneMesh.new(); cm.size = Vector2(80, 1.1)
	var calcada := MeshInstance3D.new(); calcada.mesh = cm; calcada.material_override = calc; calcada.position = Vector3(10, 0.16, -0.75); add_child(calcada)
	mat_rua.append([calc, 2.0])
	var guia := _pbr("concreto", Color(0.92, 0.9, 0.88), Vector3(80.0 / 1.5, 1, 1))
	_caixa(Vector3(80, 0.16, 0.18), Vector3(10, 0.08, -0.12), guia, self)
	mat_rua.append([guia, 1.5])
	var sarj := StandardMaterial3D.new(); sarj.albedo_color = Color(0.06, 0.06, 0.07); sarj.roughness = 0.6
	_caixa(Vector3(80, 0.02, 0.25), Vector3(10, 0.005, 0.12), sarj, self)
	# chão escuro atrás do muro (trilhos) e lá no fundo
	var terra := StandardMaterial3D.new(); terra.albedo_color = Color(0.16, 0.13, 0.12); terra.roughness = 1.0
	var tm := PlaneMesh.new(); tm.size = Vector2(1200, 600)
	var t_ := MeshInstance3D.new(); t_.mesh = tm; t_.material_override = terra; t_.position = Vector3(0, -0.02, -300); add_child(t_)
	# muro em laço: placa com a pixação, pilares e capa (2 cópias de 24 m + 1 de folga)
	var muro_m := _mat("muro_albedo", "muro_normal", Color.WHITE, Vector3.ONE, false, 0.95)
	var pil_m := _pbr("concreto", Color(0.86, 0.82, 0.76), Vector3(0.9, 0.9, 0.9), true)
	for k in 3:
		var seg := Node3D.new()
		var qm := QuadMesh.new(); qm.size = Vector2(LARG_MURO, 1.82)
		var placa := MeshInstance3D.new(); placa.mesh = qm; placa.material_override = muro_m
		placa.position = Vector3(LARG_MURO / 2.0, 0.16 + 0.91, Z_MURO + 0.11); seg.add_child(placa)
		_pixos(seg)
		_caixa(Vector3(LARG_MURO, 1.82, 0.2), Vector3(LARG_MURO / 2.0, 0.16 + 0.91, Z_MURO), pil_m, seg)
		_caixa(Vector3(LARG_MURO, 0.1, 0.32), Vector3(LARG_MURO / 2.0, 0.16 + 1.87, Z_MURO + 0.02), pil_m, seg)
		for p in 16:
			_caixa(Vector3(0.3, 2.0, 0.34), Vector3(p * 3.0 + 0.15, 0.16 + 1.0, Z_MURO + 0.04), pil_m, seg)
			_caixa(Vector3(0.38, 0.08, 0.42), Vector3(p * 3.0 + 0.15, 0.16 + 2.04, Z_MURO + 0.04), pil_m, seg)
		# poste de luz, caixa de energia, lixeira e latas de spray no pé do muro
		for off in [0.0, 24.0]:
			var lp := _ph("street_lamp_01"); lp.position = Vector3(off + 5.0, 0.16, -0.95); seg.add_child(lp)
			var lx := _ph("metal_trash_can"); lx.position = Vector3(off + 19.2, 0.16 + 0.07, -0.8); lx.rotation_degrees.y = 25; seg.add_child(lx)
			var bu := _ph("water_manhole_cover"); bu.position = Vector3(off + 11.0, 0.0, 3.6); seg.add_child(bu)
		var ub := _ph("utility_box_01"); ub.position = Vector3(13.5, 0.16, Z_MURO + 0.38); seg.add_child(ub)
		for sx in [8.6, 33.4]:
			var sp := _ph("spray_paint_bottles"); sp.position = Vector3(sx, 0.16, Z_MURO + 0.25); seg.add_child(sp)
		_sombras(seg)
		seg.set_meta("k", k)
		_faixa(seg, LARG_MURO)
	# trilhos atrás do muro
	var trilho := StandardMaterial3D.new(); trilho.albedo_color = Color(0.32, 0.3, 0.3); trilho.metallic = 0.8; trilho.roughness = 0.35
	for zz in [Z_TRILHO - 0.72, Z_TRILHO + 0.72]:
		_caixa(Vector3(600, 0.12, 0.08), Vector3(0, 0.2, zz), trilho, self)
	_postes()
	_rede_aerea()
	# favela perto (laço de 131,5 m) e mais ao fundo (laço de 259 m), em morro
	var fp: PackedScene = load("res://assets/modelos/favela.glb")
	for k in 3:
		var n := fp.instantiate() as Node3D
		n.position = Vector3(0, 0, -24.0); _aplica_mats(n)
		n.set_meta("k", k); _faixa(n, 132.0)
	# segunda fileira, espelhada e mais alta (no morro), para não repetir a da frente
	for k in 3:
		var holder := Node3D.new()
		var n := fp.instantiate() as Node3D
		n.scale = Vector3(-1.0, 1.2, 1.0); n.position = Vector3(40.0, 4.0, -62.0); _aplica_mats(n)
		holder.add_child(n); holder.set_meta("k", k); _faixa(holder, 132.0)
	# morro sob a favela do fundo
	var morro := StandardMaterial3D.new(); morro.albedo_color = Color(0.22, 0.2, 0.17); morro.roughness = 1
	var mm := BoxMesh.new(); mm.size = Vector3(1200, 12, 60)
	var mi := MeshInstance3D.new(); mi.mesh = mm; mi.material_override = morro; mi.position = Vector3(0, -2.0, -95); mi.rotation_degrees.x = 4; add_child(mi)
	# paredão de prédios lá longe (imagem do jogo 2D, recortada contra o céu)
	var lm := StandardMaterial3D.new(); lm.albedo_texture = _tex("longe"); lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	lm.alpha_scissor_threshold = 0.5; lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; lm.albedo_color = Color(0.95, 0.8, 0.85)
	lm.disable_receive_shadows = true
	for k in 3:
		var q := QuadMesh.new(); q.size = Vector2(900, 116)
		var lg := MeshInstance3D.new(); lg.mesh = q; lg.material_override = lm; lg.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var nn := Node3D.new(); nn.add_child(lg); lg.position = Vector3(450, 50, -420)
		nn.set_meta("k", k); _faixa(nn, 900.0)
	cena_obst = (load("res://assets/modelos/obstaculos.glb") as PackedScene).instantiate()
	cena_pombo = load("res://assets/modelos/pombo.glb")

# postes de concreto com cruzetas e a fiação caída entre eles (laço de 48 m, 2 postes)
func _postes() -> void:
	var conc := StandardMaterial3D.new(); conc.albedo_color = Color(0.58, 0.56, 0.53); conc.roughness = 0.9
	var esc := StandardMaterial3D.new(); esc.albedo_color = Color(0.13, 0.12, 0.12); esc.roughness = 0.7
	var fio := StandardMaterial3D.new(); fio.albedo_color = Color(0.05, 0.045, 0.05); fio.roughness = 0.6
	fio.cull_mode = BaseMaterial3D.CULL_DISABLED
	const W := 48.0
	var xs := [7.0, 31.0]
	var alt := [8.6, 9.2]
	for k in 3:
		var seg := Node3D.new()
		for i in 2:
			var x: float = xs[i]; var h: float = alt[i]
			var cm := CylinderMesh.new(); cm.top_radius = 0.11; cm.bottom_radius = 0.16; cm.height = h; cm.radial_segments = 10
			var po := MeshInstance3D.new(); po.mesh = cm; po.material_override = conc; po.position = Vector3(x, h / 2.0, -2.1); seg.add_child(po)
			_caixa(Vector3(1.9, 0.1, 0.12), Vector3(x, h - 0.5, -2.1), conc, seg)
			_caixa(Vector3(1.3, 0.1, 0.12), Vector3(x, h - 1.4, -2.1), conc, seg)
			if i == 0:
				var tr := CylinderMesh.new(); tr.top_radius = 0.32; tr.bottom_radius = 0.32; tr.height = 0.9
				var tm := MeshInstance3D.new(); tm.mesh = tr; tm.material_override = esc; tm.position = Vector3(x + 0.45, h - 2.6, -2.1); seg.add_child(tm)
		# fios: catenárias entre os postes (inclui o vão que liga com a próxima cópia)
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var vaos := [[xs[0], alt[0], xs[1], alt[1]], [xs[1], alt[1], xs[0] + W, alt[0]]]
		for v in vaos:
			for f in [[-0.85, 0.5, 0.9, 0.022], [0.85, 0.5, 0.8, 0.022], [-0.55, 1.4, 1.2, 0.03], [0.55, 1.4, 1.1, 0.03], [0.0, 2.4, 1.5, 0.05]]:
				var pts := []
				for j in 25:
					var u := j / 24.0
					var x: float = lerpf(v[0], v[2], u) + float(f[0])
					var y: float = lerpf(v[1], v[3], u) - float(f[1]) - float(f[2]) * 4.0 * u * (1.0 - u)
					pts.append(Vector3(x, y, -2.1))
				for j in 24:
					var a: Vector3 = pts[j]; var b: Vector3 = pts[j + 1]; var hh: float = f[3] * 0.5
					st.add_vertex(a + Vector3(0, hh, 0)); st.add_vertex(b + Vector3(0, hh, 0)); st.add_vertex(b - Vector3(0, hh, 0))
					st.add_vertex(a + Vector3(0, hh, 0)); st.add_vertex(b - Vector3(0, hh, 0)); st.add_vertex(a - Vector3(0, hh, 0))
		st.generate_normals()
		var fm := MeshInstance3D.new(); fm.mesh = st.commit(); fm.material_override = fio; seg.add_child(fm)
		seg.set_meta("k", k); _faixa(seg, W)

# rede aérea da CPTM: postes de aço com braço sobre a via, fio de contato e cabo mensageiro (laço de 60 m)
func _rede_aerea() -> void:
	var aco := StandardMaterial3D.new(); aco.albedo_color = Color(0.42, 0.44, 0.46); aco.metallic = 0.6; aco.roughness = 0.45
	var fio := StandardMaterial3D.new(); fio.albedo_color = Color(0.12, 0.1, 0.08); fio.roughness = 0.5
	for k in 3:
		var seg := Node3D.new()
		for px in [10.0, 40.0]:
			_caixa(Vector3(0.28, 7.2, 0.28), Vector3(px, 3.6, Z_TRILHO - 2.4), aco, seg)
			_caixa(Vector3(0.14, 0.14, 3.2), Vector3(px, 6.6, Z_TRILHO - 0.9), aco, seg)
			_caixa(Vector3(0.1, 0.9, 0.1), Vector3(px, 6.2, Z_TRILHO), aco, seg)
		_caixa(Vector3(60.0, 0.03, 0.03), Vector3(30.0, 5.75, Z_TRILHO), fio, seg)
		_caixa(Vector3(60.0, 0.04, 0.04), Vector3(30.0, 6.55, Z_TRILHO), fio, seg)
		seg.set_meta("k", k); _faixa(seg, 60.0)

# nuvens grandes e macias no céu, andando devagar (bem longe: quase não têm paralaxe)
func _nuvens() -> void:
	var m := StandardMaterial3D.new(); m.albedo_texture = _tex("nuvens"); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.disable_fog = true; m.albedo_color = Color(1, 1, 1, 0.92)
	for k in 3:
		var nn := Node3D.new()
		for j in 3:
			var q := QuadMesh.new(); q.size = Vector2(520, 195)
			var mi := MeshInstance3D.new(); mi.mesh = q; mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mi.position = Vector3(j * 560.0 + 200.0, 150.0 + j * 35.0, -700.0 - j * 60.0); mi.scale = Vector3(1.0 if j % 2 == 0 else -1.0, 1, 1)
			nn.add_child(mi)
		nn.set_meta("k", k); nn.set_meta("lento", 0.08); _faixa(nn, 1680.0)

func _rola_faixas() -> void:
	for f in faixas:
		var no: Node3D = f[0]; var w: float = f[1]; var k: int = no.get_meta("k")
		var f_: float = no.get_meta("lento") if no.has_meta("lento") else 1.0
		no.position.x = -fposmod(rolagem * f_ + t * (2.0 if f_ < 1.0 else 0.0), w) + (k - 1) * w
	for mr in mat_rua:
		var m: StandardMaterial3D = mr[0]; var tile: float = mr[1]
		m.uv1_offset.x = fposmod(rolagem / tile, 1.0)

# ---------------------------------------------------------------- skatista
func _skatista() -> void:
	sk = Node3D.new(); add_child(sk)
	var cena: Node3D = (load("res://assets/modelos/skatista.glb") as PackedScene).instantiate()
	sk.add_child(cena)
	_esconde_cubo(cena)
	sk_anim = cena.find_child("AnimationPlayer", true, false)
	if sk_anim:
		for n in ["andar", "remar", "agachar"]:
			if sk_anim.has_animation(n): sk_anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
		for n in ["ollie", "queda"]:
			if sk_anim.has_animation(n): sk_anim.get_animation(n).loop_mode = Animation.LOOP_NONE
		_clipe("andar", 0.0)
	_nova_prancha()
	_sombras(cena)
	_tecido_fosco(cena)

func _tecido_fosco(n: Node) -> void:
	# a roupa veio com brilho de plástico (spec/gloss convertido): deixa o tecido fosco
	for c in n.get_children():
		if c is MeshInstance3D:
			var mi := c as MeshInstance3D
			for i in mi.mesh.get_surface_count():
				var m := mi.get_active_material(i)
				if m is StandardMaterial3D:
					var f := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					f.roughness_texture = null
					f.roughness = 0.82
					f.metallic = 0.0
					f.metallic_texture = null
					f.metallic_specular = 0.25
					mi.set_surface_override_material(i, f)
		_tecido_fosco(c)

func _nova_prancha() -> void:
	var pivo := Node3D.new(); pivo.name = "PivoPrancha"; sk.add_child(pivo)
	pivo.position = Vector3(0, PIV_Y, 0)
	prancha = (load("res://assets/modelos/prancha.glb") as PackedScene).instantiate()
	_esconde_cubo(prancha)
	prancha.position.y = -PIV_Y
	pivo.add_child(prancha)
	_sombras(prancha)

func _clipe(nome: String, mistura := 0.18, vel_clipe := 1.0, inicio := 0.0) -> void:
	if not sk_anim or clipe_atual == nome: return
	clipe_atual = nome
	sk_anim.play(nome, mistura, vel_clipe)
	if inicio > 0.0: sk_anim.seek(inicio, true)

# pixações de spray (artes do Junior) coladas no muro como decalques, entre os pilares
const PIXOS := [
	# [arte, vão (0 a 15), altura do centro (m), altura (m) ou -largura se for comprida, giro (graus)]
	["redhook", 0, 1.32, -2.6, -2.0],
	["artist", 2, 1.10, -2.55, 3.0],
	["fantasma", 5, 1.07, 1.62, -4.0],
	["lampada", 7, 1.08, 1.6, 2.5],
	["music", 9, 1.08, 1.5, -3.0],
	["coroa", 11, 1.12, 1.45, 5.0],
	["wasd", 13, 1.06, 1.66, -2.5],
	["artist", 15, 1.40, -2.1, -6.0],
]
var _mat_pixo := {}
func _pixos(seg: Node3D) -> void:
	for p in PIXOS:
		var nome: String = p[0]
		if not _mat_pixo.has(nome):
			var m := StandardMaterial3D.new()
			m.albedo_texture = load("res://assets/tex/pixos/%s.png" % nome)
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.roughness = 0.6
			m.albedo_color = Color(0.92, 0.92, 0.92)
			m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			_mat_pixo[nome] = m
		var mat: StandardMaterial3D = _mat_pixo[nome]
		var tx: Texture2D = mat.albedo_texture
		var asp := float(tx.get_width()) / float(tx.get_height())
		var tam: float = p[3]
		var sz := Vector2(-tam, -tam / asp) if tam < 0.0 else Vector2(tam * asp, tam)
		var q := QuadMesh.new(); q.size = sz
		var mi := MeshInstance3D.new(); mi.mesh = q; mi.material_override = mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.position = Vector3(int(p[1]) * 3.0 + 1.65, p[2], Z_MURO + 0.114)
		mi.rotation_degrees.z = p[4]
		seg.add_child(mi)

func _esconde_cubo(n: Node) -> void:
	var c := n.find_child("Cube", true, false)
	if c: c.queue_free()

func _sombras(n: Node) -> void:
	for c in n.get_children():
		if c is GeometryInstance3D: (c as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		_sombras(c)


func _anima_skatista(dt: float) -> void:
	var piv: Node3D = sk.get_node("PivoPrancha")
	if not morto.is_empty():
		return
	sk.position = Vector3(0, py, Z_PISTA)
	piv.rotation = Vector3.ZERO
	if not no_chao:
		# kickflip: a prancha dá uma volta no eixo do comprimento na primeira metade do pulo
		var fl := clampf(t_ar / 0.42, 0.0, 1.0)
		piv.rotation.x = fl * TAU if fl < 1.0 else 0.0
		piv.position.y = PIV_Y + sin(fl * PI) * 0.12
		_clipe("ollie", 0.08, 1.1, 0.7)     # mocap "Standing Jump": começa no impulso, o corpo já sobe pelo jogo
	elif abaixado:
		piv.position.y = PIV_Y
		_clipe("agachar", 0.12, 1.0)
	else:
		piv.position.y = PIV_Y
		var ciclo := fmod(t, 6.0)
		if (estado == Estado.JOGANDO or estado == Estado.MENU) and ciclo < 2.25:
			_clipe("remar", 0.2)
		else:
			_clipe("andar", 0.3)

# ---------------------------------------------------------------- trem
func _trem() -> void:
	trem = Node3D.new(); add_child(trem)
	var cena: Node3D = (load("res://assets/modelos/trem.glb") as PackedScene).instantiate()
	var vag: Node3D = cena.find_child("vagao", true, false)
	var cab: Node3D = cena.find_child("cabine", true, false)
	var carros := []
	for i in 4:
		var src: Node3D = cab if (i == 3 or i == 0) else vag
		var c: Node3D = src.duplicate()
		c.position = Vector3(i * 20.6, 0, 0)
		if i == 0: c.rotation_degrees.y = 180
		trem.add_child(c); carros.append(c)
	cena.queue_free()
	trem.position = Vector3(-999, 0.25, Z_TRILHO)
	trem.visible = false
	_sombras(trem)

# um rato atravessa a calçada de vez em quando
var rato: Node3D
var rato_t := 12.0
var rato_x := 99.0
func _move_rato(dt: float) -> void:
	if rato == null:
		rato = _ph("street_rat"); rato.scale = Vector3.ONE * 1.6; add_child(rato); rato.visible = false; _sombras(rato)
	rato_t -= dt
	if not rato.visible and rato_t <= 0.0:
		rato.visible = true; rato_x = 14.0; rato_t = randf_range(18.0, 30.0)
	if rato.visible:
		var v_mundo := vel if estado == Estado.JOGANDO else 0.0
		rato_x -= (4.5 + v_mundo) * dt
		rato.position = Vector3(rato_x, 0.16, -0.45 + sin(rato_x * 3.0) * 0.04)
		rato.rotation_degrees.y = -90 + sin(t * 30.0) * 4.0
		if rato_x < -14.0: rato.visible = false

func _move_trem(dt: float) -> void:
	trem_t += dt
	if not trem.visible and trem_t >= 30.0:
		trem_t = 0.0; trem.visible = true; trem_x = -100.0; juntas_passadas.clear()
		_toca("trem_buzina", 0.0, -6.0)
		if trem_som and not mudo: trem_som.play()
	if trem.visible:
		var v_trem := 17.0                     # sempre mais rápido que o skatista: ultrapassa
		var v_mundo := vel if estado == Estado.JOGANDO else (0.0 if not morto.is_empty() else 3.0)
		trem_x += (v_trem - v_mundo) * dt
		trem.position.x = trem_x
		trem_som.global_position = Vector3(clampf(0.0, trem_x - 10.0, trem_x + 72.0), 2.0, Z_TRILHO)
		# ta-tá das rodas: cada truque passando pela frente da câmera
		for i in 8:
			var bx := trem_x + floorf(i / 2.0) * 20.6 + (-6.8 if i % 2 == 0 else 6.8)
			if bx > 2.8 and not juntas_passadas.has(i):
				juntas_passadas[i] = true; _toca("trem_junta", 0.0, -4.0)
		if trem_x > 140.0:
			trem.visible = false; trem_som.stop()

# ---------------------------------------------------------------- partículas
func _particulas() -> void:
	poeira = GPUParticles3D.new()
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(-1, 0.5, 0); pm.spread = 35.0
	pm.initial_velocity_min = 0.6; pm.initial_velocity_max = 1.8
	pm.gravity = Vector3(0, 0.15, 0); pm.damping_min = 1.0; pm.damping_max = 2.0
	pm.scale_min = 0.6; pm.scale_max = 1.4
	var curva := CurveTexture.new(); var cv := Curve.new(); cv.add_point(Vector2(0, 0.3)); cv.add_point(Vector2(1, 1.6)); curva.curve = cv
	pm.scale_curve = curva
	var grad := Gradient.new(); grad.set_color(0, Color(0.78, 0.7, 0.62, 0.45)); grad.set_color(1, Color(0.78, 0.7, 0.62, 0.0))
	var gt := GradientTexture1D.new(); gt.gradient = grad; pm.color_ramp = gt
	poeira.process_material = pm
	var q := QuadMesh.new(); q.size = Vector2(0.35, 0.35)
	var qm := StandardMaterial3D.new(); qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; qm.vertex_color_use_as_albedo = true
	var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	for yy in 64:
		for xx in 64:
			var d := Vector2(xx - 31.5, yy - 31.5).length() / 32.0
			img.set_pixel(xx, yy, Color(1, 1, 1, clampf(1.0 - d, 0, 1) ** 2))
	qm.albedo_texture = ImageTexture.create_from_image(img)
	q.material = qm; poeira.draw_pass_1 = q
	poeira.amount = 48; poeira.lifetime = 0.9; poeira.one_shot = false; poeira.emitting = false; poeira.explosiveness = 0.9
	poeira.local_coords = false
	add_child(poeira)
	# folhas caindo das árvores, levadas pelo vento
	folhas = GPUParticles3D.new()
	var fm := ParticleProcessMaterial.new()
	fm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; fm.emission_box_extents = Vector3(14, 0.5, 3)
	fm.direction = Vector3(-1, -0.4, 0.3); fm.spread = 25; fm.initial_velocity_min = 0.8; fm.initial_velocity_max = 2.0
	fm.gravity = Vector3(-0.6, -0.9, 0); fm.angular_velocity_min = -220; fm.angular_velocity_max = 220
	fm.turbulence_enabled = true; fm.turbulence_noise_strength = 1.2; fm.turbulence_noise_scale = 3.0
	fm.color = Color(0.48, 0.52, 0.2)
	fm.hue_variation_min = -0.06; fm.hue_variation_max = 0.08
	folhas.process_material = fm
	var fq := QuadMesh.new(); fq.size = Vector2(0.09, 0.05)
	var fmat := StandardMaterial3D.new(); fmat.vertex_color_use_as_albedo = true; fmat.cull_mode = BaseMaterial3D.CULL_DISABLED; fmat.roughness = 0.8
	fq.material = fmat; folhas.draw_pass_1 = fq
	folhas.amount = 40; folhas.lifetime = 6.0; folhas.position = Vector3(8, 5, -3)
	folhas.visibility_aabb = AABB(Vector3(-30, -10, -10), Vector3(60, 20, 20))
	add_child(folhas)

func _levanta_poeira(qtd: int, pos: Vector3) -> void:
	poeira.global_position = pos
	poeira.amount = qtd
	poeira.restart(); poeira.emitting = true

# ---------------------------------------------------------------- sons
func _sons() -> void:
	for n in ["ollie", "aterrissa", "tombo", "trem_junta", "trem_buzina", "pombo", "bip"]:
		sons[n] = load("res://assets/sons/%s.wav" % n)
	som_rodas = AudioStreamPlayer.new()
	var r: AudioStreamWAV = load("res://assets/sons/rodas.wav")
	r.loop_mode = AudioStreamWAV.LOOP_FORWARD; r.loop_end = r.data.size() / 2
	som_rodas.stream = r; som_rodas.volume_db = -14; add_child(som_rodas)
	trem_som = AudioStreamPlayer3D.new()
	var tr: AudioStreamWAV = load("res://assets/sons/trem_ronco.wav")
	tr.loop_mode = AudioStreamWAV.LOOP_FORWARD; tr.loop_end = tr.data.size() / 2
	trem_som.stream = tr; trem_som.unit_size = 14.0; trem_som.max_db = 2.0; trem_som.volume_db = -2.0
	trem_som.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_PHYSICS_STEP
	add_child(trem_som)

func _toca(n: String, pitch_var := 0.08, db := 0.0) -> void:
	if mudo or not sons.has(n): return
	var p := AudioStreamPlayer.new(); p.stream = sons[n]; p.volume_db = db
	p.pitch_scale = 1.0 + randf_range(-pitch_var, pitch_var)
	add_child(p); p.play(); p.finished.connect(p.queue_free)

# ---------------------------------------------------------------- obstáculos
const TIPOS := {
	"cone": {"larg": 0.44, "alt": 0.72},
	"tambor": {"larg": 0.56, "alt": 0.87},
	"sacos": {"larg": 1.2, "alt": 0.57},
	"barreira": {"larg": 1.54, "alt": 0.82},
	"caixote": {"larg": 0.82, "alt": 0.68},
	"pneu": {"larg": 0.6, "alt": 0.6},
}
var PH := {}
func _ph(n: String) -> Node3D:
	if not PH.has(n): PH[n] = load("res://assets/ph/modelos/%s/%s.gltf" % [n, n])
	return (PH[n] as PackedScene).instantiate()

func _monta_obstaculo(tipo: String) -> Node3D:
	var no := Node3D.new()
	match tipo:
		"cone": no.add_child((cena_obst.find_child("cone", true, false) as Node3D).duplicate()); no.get_child(0).position = Vector3.ZERO
		"tambor": no.add_child(_ph("Barrel_01"))
		"barreira": no.add_child(_ph("concrete_road_barrier"))
		"pneu":
			var p := _ph("old_tyre"); p.position.y = 0.3; no.add_child(p)
		"caixote":
			for k in 2:
				var c := _ph("wooden_crate_01"); c.position = Vector3(randf_range(-0.04, 0.04), k * 0.34, 0); c.rotation_degrees.y = randf_range(-6, 6); no.add_child(c)
		"sacos":
			for xx in [-0.38, 0.0, 0.4]:
				var c := _ph("trashbag"); c.position = Vector3(xx, 0, randf_range(-0.12, 0.12)); c.rotation_degrees.y = randf_range(0, 360)
				c.scale = Vector3.ONE * randf_range(0.85, 1.05); no.add_child(c)
	return no

func _novo_obstaculo() -> void:
	var m := dist
	var tipo: String
	if (m > 250.0 and randf() < 0.24) or pombo_teste:
		tipo = "pombo"
	else:
		tipo = ["cone", "tambor", "sacos", "barreira", "caixote", "pneu"][randi() % 6]
	var o := {"tipo": tipo, "x": 16.0}
	var no: Node3D
	if tipo == "pombo":
		no = cena_pombo.instantiate(); no.scale = Vector3.ONE * 0.34
		o["y"] = 1.22; o["larg"] = 0.4; o["alt"] = 0.25; o["fase"] = randf() * 10.0
		no.rotation_degrees.y = 0
		_toca("pombo", 0.1, -10.0)
	else:
		no = _monta_obstaculo(tipo)
		no.rotation_degrees.y = randf_range(-8, 8)
		o["y"] = 0.0; o["larg"] = TIPOS[tipo]["larg"]; o["alt"] = TIPOS[tipo]["alt"]
	_sombras(no)
	add_child(no)
	o["no"] = no
	obst.append(o)
	if tipo != "pombo" and m > 450.0 and randf() < 0.25:
		var c := _monta_obstaculo("cone")
		add_child(c); _sombras(c)
		obst.append({"tipo": "cone", "x": 16.0 + o["larg"] / 2.0 + 0.5, "y": 0.0, "larg": 0.44, "alt": 0.72, "no": c})
	prox = randf_range(11.0, 18.0) + vel * 0.9

func _atualiza_obstaculos(dt: float, dx: float) -> void:
	for o in obst:
		o["x"] -= dx * (1.25 if o["tipo"] == "pombo" else 1.0)
		var no: Node3D = o["no"]
		if o["tipo"] == "pombo":
			var f: float = o["fase"] + t
			no.position = Vector3(o["x"], o["y"] + sin(f * 9.0) * 0.04, Z_PISTA)
			# asas: batem rápido e planam
			var bate := fmod(f, 2.4) < 1.6
			var ang := sin(f * 16.0) * 0.9 if bate else 0.25
			for lado in ["pb_ombro1", "pb_ombro-1"]:
				var w: Node3D = no.find_child(lado, true, false)
				if w: w.rotation.x = ang * (1.0 if lado == "pb_ombro1" else -1.0)
		else:
			no.position = Vector3(o["x"], 0.16 if false else 0.0, Z_PISTA)
	var vivos := []
	for o in obst:
		if o["x"] < -14.0: (o["no"] as Node).queue_free()
		else: vivos.append(o)
	obst = vivos

func _caixa_skatista() -> Rect2:
	# retângulo (x, y) para colisão
	if no_chao and abaixado: return Rect2(-0.3, 0.0, 0.6, 1.12)
	if not no_chao: return Rect2(-0.28, py + 0.12, 0.56, 1.55)
	return Rect2(-0.28, 0.0, 0.56, 1.75)

func _colide() -> Dictionary:
	var b := _caixa_skatista()
	for o in obst:
		var r := Rect2(o["x"] - o["larg"] / 2.0 + 0.05, o["y"], o["larg"] - 0.1, o["alt"] - 0.04)
		if b.intersects(r): return o
	return {}

# ---------------------------------------------------------------- tombo com física (Jolt)
func _corpo_rigido(no: Node3D, forma: Shape3D, massa: float, imp: Vector3, giro: Vector3) -> RigidBody3D:
	var rb := RigidBody3D.new(); rb.mass = massa
	var cs := CollisionShape3D.new(); cs.shape = forma; rb.add_child(cs)
	add_child(rb); rb.global_transform = no.global_transform
	no.reparent(rb, true)
	rb.apply_central_impulse(imp); rb.apply_torque_impulse(giro)
	return rb

func _chao_fisico() -> void:
	if has_node("ChaoFisico"): return
	var sb := StaticBody3D.new(); sb.name = "ChaoFisico"
	var cs := CollisionShape3D.new(); var wb := WorldBoundaryShape3D.new(); cs.shape = wb; sb.add_child(cs)
	var muro := CollisionShape3D.new(); var bx := BoxShape3D.new(); bx.size = Vector3(400, 4, 0.4); muro.shape = bx; muro.position = Vector3(0, 2, Z_MURO); sb.add_child(muro)
	var guia := CollisionShape3D.new(); var gb := BoxShape3D.new(); gb.size = Vector3(400, 0.16, 1.4); guia.shape = gb; guia.position = Vector3(0, 0.08, -0.7); sb.add_child(guia)
	add_child(sb)

func _morre(o: Dictionary) -> void:
	estado = Estado.MORTO
	tremor = 0.35
	_toca("tombo", 0.05, 0.0)
	som_rodas.stop()
	_chao_fisico()
	var piv: Node3D = sk.get_node("PivoPrancha")
	var bx := BoxShape3D.new(); bx.size = Vector3(0.82, 0.1, 0.22)
	morto["prancha"] = _corpo_rigido(piv, bx, 2.5, Vector3(vel * 0.9, 2.2, 0.3), Vector3(0.2, 0.4, 1.2))
	morto["vx"] = vel * 0.45; morto["vy"] = 1.2; morto["a"] = 0.0; morto["t"] = 0.0
	morto["y"] = sk.position.y; morto["x"] = 0.0
	_clipe("queda", 0.08)
	if o["tipo"] != "pombo":
		var no: Node3D = o["no"]
		var forma := BoxShape3D.new(); forma.size = Vector3(o["larg"], o["alt"], 0.5)
		var rb := _corpo_rigido(no, forma, 4.0, Vector3(vel * 1.2, 2.0, randf_range(-0.6, 0.6)), Vector3(randf(), randf(), 2.0))
		obst.erase(o)
		morto["obj"] = rb
	_levanta_poeira(40, Vector3(0.3, 0.2, Z_PISTA))

func _anima_morto(dt: float) -> void:
	morto["t"] += dt
	morto["vy"] -= G * dt
	morto["x"] += morto["vx"] * dt
	morto["y"] += morto["vy"] * dt
	if morto["y"] <= 0.0:
		morto["y"] = 0.0; morto["vy"] = 0.0; morto["vx"] *= 0.86
	else:
		morto["a"] += dt * 5.5
	# a animação de queda (mocap) já deita o corpo; aqui só desce a altura do shape (o skate saiu de baixo)
	var desce: float = 0.08 * clampf(morto["t"] / 1.4, 0.0, 1.0)
	sk.position = Vector3(morto["x"], morto["y"] - desce, Z_PISTA)
	sk.rotation.z = 0.0

# ---------------------------------------------------------------- laço
func _physics_process(dt: float) -> void:
	if estado == Estado.PAUSA or estado == Estado.RECORDES and est_ant == Estado.PAUSA: return
	t += dt
	var jogando := estado == Estado.JOGANDO
	if (estado == Estado.MENU or estado == Estado.FIM or estado == Estado.NOME or estado == Estado.RECORDES) and morto.is_empty():
		rolagem += 3.0 * dt
	if jogando:
		vel = minf(MAX_V, vel + 0.065 * dt)
		var dx := vel * dt
		dist += dx; rolagem += dx
		if not no_chao:
			t_ar += dt
			var g := G * (1.6 if abaixado else (0.4 if (segura and t_segura < 0.24) else 1.0))
			if segura: t_segura += dt
			vy -= g * dt; py += vy * dt
			if py <= 0.0:
				py = 0.0; vy = 0.0; no_chao = true; t_ar = 0.0
				_toca("aterrissa"); _levanta_poeira(26, Vector3(0, 0.05, Z_PISTA))
				tremor = maxf(tremor, 0.06)
		prox -= dx
		if prox <= 0: _novo_obstaculo()
		_atualiza_obstaculos(dt, dx)
		var o := _colide()
		if not o.is_empty(): _morre(o)
		var m := int(dist)
		if m >= ult_bip + 100:
			ult_bip = m - m % 100; _toca("bip", 0.0, -8.0)
		hud_d.text = "DISTÂNCIA  %05d" % m
		som_rodas.pitch_scale = 0.7 + vel / MAX_V * 0.7
		som_rodas.volume_db = -20.0 + vel / MAX_V * 8.0 if no_chao else -40.0
	elif estado == Estado.MORTO or (not morto.is_empty()):
		_atualiza_obstaculos(dt, 0.0)
		_anima_morto(dt)
		if estado == Estado.MORTO and morto["t"] > 1.8:
			var m := int(dist)
			_tela(Estado.NOME if _entra_no_top(m) else Estado.FIM)
	_rola_faixas()
	_move_trem(dt)
	_move_rato(dt)
	_anima_skatista(dt)
	_camera(dt)
	folhas.process_material.gravity = Vector3(-0.6 - vel * 0.12 + ruido.get_noise_2d(t * 0.3, 50.0) * 1.5, -0.9, 0)

func _camera(dt: float) -> void:
	# câmera na mão: balanço suave de ruído coerente, que cresce com a velocidade
	var v := vel if estado == Estado.JOGANDO else 2.0
	var a := 0.02 + v * 0.0035
	var ox := ruido.get_noise_2d(t * 0.35, 11.0) * a
	var oy := ruido.get_noise_2d(33.0, t * 0.35) * a * 0.7
	if tremor > 0.001:
		ox += randf_range(-1, 1) * tremor * 0.12; oy += randf_range(-1, 1) * tremor * 0.12
		tremor *= pow(0.02, dt)
	var alvo_x := 2.8 + v * 0.05
	cam.position = Vector3(alvo_x + ox, 1.5 + oy + py * 0.18, 8.6)
	cam.look_at(Vector3(alvo_x + ox * 0.5, 1.75 + py * 0.3, 0.0))
	cam.rotate_object_local(Vector3(0, 0, 1), ruido.get_noise_2d(t * 0.2, 77.0) * 0.006)

# ---------------------------------------------------------------- controles
func _pula() -> void:
	if estado in [Estado.MENU, Estado.FIM]:
		_comeca(); return
	if estado != Estado.JOGANDO: return
	segura = true
	if no_chao and not abaixado:
		no_chao = false; vy = 6.0; t_segura = 0.0; t_ar = 0.0
		_toca("ollie")

func _input(ev: InputEvent) -> void:
	# na tela de salvar o recorde, Esc recomeça sem salvar (antes da caixa de texto pegar a tecla)
	if estado == Estado.NOME and ev is InputEventKey and ev.pressed and not ev.echo and (ev as InputEventKey).keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled(); _comeca()

func _unhandled_input(ev: InputEvent) -> void:
	if ev.is_action_pressed("pular") and not ev.is_echo(): _pula()
	elif ev.is_action_released("pular"): segura = false
	elif ev.is_action_pressed("abaixar"): abaixado = true
	elif ev.is_action_released("abaixar"): abaixado = false
	elif ev.is_action_pressed("pausar"): _alterna_pausa()
	elif ev.is_action_pressed("mudo"): _alterna_mudo()
	elif ev is InputEventScreenTouch or ev is InputEventMouseButton:
		var pos: Vector2 = ev.position
		var lado_esq := pos.x < get_viewport().get_visible_rect().size.x * 0.35
		var pressed: bool = ev.pressed
		if ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index != MOUSE_BUTTON_LEFT: return
		if lado_esq and estado == Estado.JOGANDO:
			abaixado = pressed
		else:
			if pressed: _pula()
			else: segura = false

func _alterna_pausa() -> void:
	pausa_foco = -1
	if estado == Estado.JOGANDO: _tela(Estado.PAUSA)
	elif estado == Estado.PAUSA: _tela(Estado.JOGANDO)

func _alterna_mudo() -> void:
	mudo = not mudo
	_som_do_jogo()

# som do jogo só durante o rolê (menu, pausa e telas de fim ficam em silêncio)
func _avisa_pagina() -> void:
	# conta pra página (caixinha da trilha) se o rolê está rodando ou parado
	if not OS.has_feature("web"): return
	var nome: String = Estado.keys()[estado]
	JavaScriptBridge.eval("try{parent.postMessage({snr:'estado',v:'%s'},'*')}catch(e){}" % nome, true)
func _som_do_jogo() -> void:
	var rolando := estado == Estado.JOGANDO or estado == Estado.MORTO
	AudioServer.set_bus_mute(0, mudo or not rolando)

var tombo_teste := false
var pausa_foco := -1   # quando a página tirou o foco do jogo (ex.: clique na caixinha de música)
func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and estado == Estado.JOGANDO:
		_tela(Estado.PAUSA); pausa_foco = Time.get_ticks_msec()
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN:
		# voltou rápido (clique no tocar/pausar da música): segue o jogo sem precisar despausar
		if estado == Estado.PAUSA and pausa_foco >= 0 and Time.get_ticks_msec() - pausa_foco < 2500:
			_tela(Estado.JOGANDO)
		pausa_foco = -1

func _comeca() -> void:
	for o in obst: (o["no"] as Node).queue_free()
	obst.clear()
	for k in ["prancha", "obj"]:
		if morto.has(k) and is_instance_valid(morto[k]):
			if k == "prancha":
				var piv: Node3D = (morto[k] as Node3D).get_child(1) if (morto[k] as Node3D).get_child_count() > 1 else null
				if piv: piv.reparent(sk, false); piv.transform = Transform3D.IDENTITY
			(morto[k] as Node).queue_free()
	if sk.has_node("PivoPrancha"): sk.get_node("PivoPrancha").free()
	_nova_prancha()
	clipe_atual = ""
	morto = {}
	sk.rotation = Vector3.ZERO
	vel = ANDAR; dist = 0.0; py = 0.0; vy = 0.0; no_chao = true; abaixado = false; segura = false
	prox = 4.0 if tombo_teste else 22.0; ult_bip = 0; t_ar = 0.0
	if not mudo: som_rodas.play()
	_tela(Estado.JOGANDO)

# ---------------------------------------------------------------- recordes
func _ler_recordes() -> void:
	recordes = []
	if FileAccess.file_exists("user://recordes.json"):
		var f := FileAccess.open("user://recordes.json", FileAccess.READ)
		var d = JSON.parse_string(f.get_as_text())
		if d is Array: recordes = d
	_hud_recorde()

func _salva_recorde(m: int, nome: String) -> void:
	recordes.append({"n": nome, "m": m, "d": Time.get_date_string_from_system()})
	recordes.sort_custom(func(a, b): return a["m"] > b["m"])
	recordes = recordes.slice(0, 5)
	var f := FileAccess.open("user://recordes.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(recordes))
	_hud_recorde()

func _melhor() -> int:
	return int(recordes[0]["m"]) if recordes.size() > 0 else 0

func _hud_recorde() -> void:
	if hud_r: hud_r.text = "RECORDE  %05d" % _melhor()

func _entra_no_top(m: int) -> bool:
	return m > 0 and (recordes.size() < 5 or m > int(recordes[-1]["m"]))

# ---------------------------------------------------------------- interface
var fonte_titulo: Font   # spray do título "Skate na rua" (Sedgwick Ave Display)
var fonte_info: Font     # informações (Anton), igual ao site
func _ui() -> void:
	ui = CanvasLayer.new(); add_child(ui)
	fonte_titulo = load("res://assets/fontes/sedgwick.woff2")
	fonte_info = load("res://assets/fontes/anton.woff2")
	var mono: Font = fonte_info
	var topo := HBoxContainer.new(); topo.set_anchors_preset(Control.PRESET_TOP_WIDE); topo.offset_left = 20; topo.offset_right = -20; topo.offset_top = 14
	ui.add_child(topo)
	hud_d = Label.new(); hud_d.text = "DISTÂNCIA  00000"
	hud_r = Label.new(); hud_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hud_r.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	for l in [hud_d, hud_r]:
		l.add_theme_font_override("font", mono); l.add_theme_font_size_override("font_size", 24)
		l.add_theme_color_override("font_color", Color(0.93, 0.9, 0.95)); l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
		l.add_theme_constant_override("shadow_offset_x", 2); l.add_theme_constant_override("shadow_offset_y", 2)
		topo.add_child(l)
	_hud_recorde()
	var centro := CenterContainer.new(); centro.set_anchors_preset(Control.PRESET_FULL_RECT); centro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(centro)
	painel = PanelContainer.new()
	var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.06, 0.04, 0.06, 0.78); sb.set_corner_radius_all(14)
	sb.content_margin_left = 34; sb.content_margin_right = 34; sb.content_margin_top = 26; sb.content_margin_bottom = 26
	painel.add_theme_stylebox_override("panel", sb)
	centro.add_child(painel)
	painel_vb = VBoxContainer.new(); painel_vb.add_theme_constant_override("separation", 12); painel.add_child(painel_vb)

func _limpa() -> void:
	for c in painel_vb.get_children(): c.queue_free()

func _rotulo(txt: String, tam: int, cor := Color(0.95, 0.93, 0.9), titulo := false) -> Label:
	var l := Label.new(); l.text = txt; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = 460
	l.add_theme_font_size_override("font_size", tam); l.add_theme_color_override("font_color", cor)
	l.add_theme_font_override("font", fonte_titulo if titulo else fonte_info)
	if titulo: l.add_theme_font_size_override("font_size", int(tam * 1.15))
	painel_vb.add_child(l); return l

func _botao(txt: String, f: Callable, sec := false) -> Button:
	var b := Button.new(); b.text = txt; b.custom_minimum_size = Vector2(220, 50)
	b.add_theme_font_override("font", fonte_titulo); b.add_theme_font_size_override("font_size", 26)
	var s := StyleBoxFlat.new(); s.bg_color = Color(0.88, 0.14, 0.1) if not sec else Color(0.18, 0.15, 0.18); s.set_corner_radius_all(10)
	var h := s.duplicate() as StyleBoxFlat; h.bg_color = s.bg_color.lightened(0.12)
	b.add_theme_stylebox_override("normal", s); b.add_theme_stylebox_override("hover", h); b.add_theme_stylebox_override("pressed", h); b.add_theme_stylebox_override("focus", h)
	b.pressed.connect(f); return b

func _linha_botoes(bs: Array) -> void:
	var hb := HBoxContainer.new(); hb.alignment = BoxContainer.ALIGNMENT_CENTER; hb.add_theme_constant_override("separation", 14)
	for b in bs: hb.add_child(b)
	painel_vb.add_child(hb)
	(bs[0] as Button).call_deferred("grab_focus")

func _tela(e: Estado) -> void:
	if e != Estado.RECORDES: est_ant = estado if estado != Estado.RECORDES else est_ant
	else: est_ant = estado
	estado = e
	get_tree().paused = false
	_som_do_jogo()
	_avisa_pagina()
	if e == Estado.JOGANDO:
		painel.visible = false; return
	painel.visible = true; _limpa()
	var m := int(dist)
	match e:
		Estado.MENU:
			_rotulo("SÃO PAULO, FIM DE TARDE", 15, Color(0.95, 0.45, 0.35))
			_rotulo("Partiu sessão?", 44, Color.WHITE, true)
			_rotulo("Pule cones, tambores, sacos de lixo, caixotes e cavaletes. Abaixe quando os pombos vierem. Quanto mais longe, mais rápido.", 17)
			_rotulo("W ou Espaço pula (segure para ir mais alto) · S ou seta para baixo abaixa · P pausa · M som", 14, Color(0.7, 0.66, 0.72))
			_linha_botoes([_botao("ANDAR", _comeca), _botao("RECORDES", func(): _tela(Estado.RECORDES), true)])
		Estado.PAUSA:
			_rotulo("Pausado", 44, Color.WHITE, true)
			_rotulo("Respira e volta pro rolê.", 17)
			_linha_botoes([_botao("CONTINUAR", func(): _tela(Estado.JOGANDO)), _botao("RECOMEÇAR", _comeca, true)])
		Estado.NOME:
			_rotulo("NOVO RECORDE!" if m > _melhor() else "VOCÊ ENTROU NO TOP 5", 15, Color(0.95, 0.45, 0.35))
			_rotulo("%d m" % m, 52, Color.WHITE, true)
			_rotulo("Deixe sua marca no ranking: até 4 letras.", 17)
			var le := LineEdit.new(); le.max_length = 4; le.placeholder_text = "AAAA"; le.alignment = HORIZONTAL_ALIGNMENT_CENTER
			le.custom_minimum_size = Vector2(220, 56); le.add_theme_font_size_override("font_size", 30); le.add_theme_font_override("font", fonte_titulo)
			le.text_changed.connect(func(tx: String):
				var limpo := ""
				for ch in tx.to_upper():
					if (ch >= "A" and ch <= "Z") or (ch >= "0" and ch <= "9"): limpo += ch
				if limpo != tx: le.text = limpo; le.caret_column = limpo.length())
			var salvar := func():
				var nome := le.text.strip_edges()
				if nome == "": le.grab_focus(); return
				_salva_recorde(m, nome); _tela(Estado.FIM)
			le.text_submitted.connect(func(_s): salvar.call())
			var hb := HBoxContainer.new(); hb.alignment = BoxContainer.ALIGNMENT_CENTER; hb.add_theme_constant_override("separation", 12)
			hb.add_child(le); hb.add_child(_botao("SALVAR", salvar)); painel_vb.add_child(hb)
			# quem não quer salvar os pontos: recomeça direto
			var hb2 := HBoxContainer.new(); hb2.alignment = BoxContainer.ALIGNMENT_CENTER
			var rec := _botao("RECOMEÇAR SEM SALVAR", _comeca, true); rec.custom_minimum_size = Vector2(452, 50)
			hb2.add_child(rec); painel_vb.add_child(hb2)
			_rotulo("Esc também recomeça sem salvar.", 13, Color(0.7, 0.66, 0.72))
			le.call_deferred("grab_focus")
		Estado.FIM:
			_rotulo("TOMOU UM TOMBO", 15, Color(0.95, 0.45, 0.35))
			_rotulo("%d m" % m, 52, Color.WHITE, true)
			_rotulo("Esse foi o melhor rolê!" if m >= _melhor() and m > 0 else "O recorde é %d m. Dá pra ir mais longe." % _melhor(), 17)
			_linha_botoes([_botao("DE NOVO", _comeca), _botao("RECORDES", func(): _tela(Estado.RECORDES), true)])
		Estado.RECORDES:
			_rotulo("Recordes", 44, Color.WHITE, true)
			if recordes.is_empty():
				_rotulo("Nenhum rolê ainda. Bora andar?", 17)
			for i in recordes.size():
				var r: Dictionary = recordes[i]
				_rotulo("%dº   %s   %d m" % [i + 1, r["n"], int(r["m"])], 20)
			_linha_botoes([_botao("VOLTAR", func(): _tela(est_ant if est_ant != Estado.RECORDES else Estado.MENU), true)])
