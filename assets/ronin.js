/* Seção Jogo: o controle RONIN.
   O vídeo (240 quadros) avança com a rolagem: gira, desmonta e liga cada peça a um card.
   Depois vêm os projetos do portfólio e, no fim de tudo, o botão Jogar.
   Three.js desenha os anéis de vidro; GSAP + ScrollTrigger + Lenis cuidam da rolagem. */
(function () {
  var sec = document.getElementById("jogo");
  if (!sec || !window.gsap || !window.ScrollTrigger) return;

  var PECAS = [
    { n: "01", t: "Botão central", d: "A shuriken acende em vermelho quando o controle liga e pulsa nas notificações.", x: .361, y: .274, lado: "e" },
    { n: "02", t: "Analógicos serrilhados", d: "Cabeça antiderrapante e anel vermelho que marca o centro, para mira fina.", x: .181, y: .392, lado: "e" },
    { n: "03", t: "Direcional em cruz", d: "Metal escuro com setas gravadas, preso num aro de pontas.", x: .258, y: .553, lado: "e" },
    { n: "04", t: "Placa de ouro velho", d: "Riscos, rachaduras e parafusos aparentes: cada controle tem a sua história.", x: .55, y: .80, lado: "e" },
    { n: "05", t: "Gatilhos de metal", d: "Curso curto e resposta seca, para disparar sem atraso.", x: .598, y: .155, lado: "d" },
    { n: "06", t: "Botões de ação", d: "Pretos e brilhantes, com as letras Y, X, B e A acesas em vermelho.", x: .50, y: .40, lado: "d" },
    { n: "07", t: "Motores de vibração", d: "Dois motores que fazem você sentir cada impacto na mão.", x: .727, y: .563, lado: "d" },
    { n: "08", t: "Pegadores de lona", d: "Tiras de couro costuradas e fivela de aço para firmar a pegada.", x: .816, y: .69, lado: "d" }
  ];
  var PORTFOLIO = "https://portfolio-jotta-omega.vercel.app/projeto/";
  var PROJETOS = [
    ["A Reforma do Brasil", "MIP · Movimento Iniciativa Popular", "a-reforma-do-brasil"],
    ["Pulsar", "Biolab&Co · pela AR Propaganda", "pulsar-biolab"],
    ["Sarcoplex e Forceplex", "Biolab&Co · pela AR Propaganda", "sarcoplex-biolab"],
    ["Integralmédica Whey", "Integralmédica", "integralmedica"],
    ["Serra da Lua", "Biojoias artesanais", "serra-da-lua"],
    ["João e Maria Bebê", "Cimed · projeto conceitual", "joao-e-maria-bebe"],
    ["Floratta Red", "Projeto conceitual", "ritmo-da-cor"],
    ["Havaianas Canarinho", "Projeto conceitual", "havaianas-canarinho"],
    ["Nescau Boost", "Projeto conceitual", "nescau-boost"],
    ["Ofie", "Projeto de estudo", "ofie"],
    ["Yogurt Cream Strawberry", "Direção de arte", "novo-trabalho-4"]
  ];
  var esc = function (t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  document.getElementById("rn-lista").innerHTML = PROJETOS.map(function (p) {
    return '<li><a href="' + PORTFOLIO + p[2] + '" target="_blank" rel="noopener"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></a></li>';
  }).join("");

  var cena = document.getElementById("rn-cena"), tela = document.getElementById("rn-tela"), ctx = tela.getContext("2d");
  var svg = document.getElementById("rn-linhas"), caixaCards = document.getElementById("rn-cards");
  caixaCards.innerHTML = PECAS.map(function (p, i) {
    return '<article class="rn-card rn-vidro" id="rn-c' + i + '"><span class="n">' + p.n + '</span><h3>' + p.t + '</h3><p>' + p.d + '</p></article>';
  }).join("");
  var cards = PECAS.map(function (_, i) { return document.getElementById("rn-c" + i); });
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- quadros: carregam quando a seção chega perto ---------- */
  var celular = innerWidth < 760, N = celular ? 120 : 240, PASTA = "assets/ronin/" + (celular ? "m/" : "f/");
  var imgs = new Array(N), ordem = [], fila = 0, carregados = 0, comecou = false;
  [16, 8, 4, 2, 1].forEach(function (passo) { for (var i = 0; i < N; i += passo) if (ordem.indexOf(i) < 0) ordem.push(i); });
  var pct = document.getElementById("rn-pct");
  function proximo() {
    if (fila >= ordem.length) return;
    var i = ordem[fila++], im = new Image();
    im.decoding = "async";
    im.onload = im.onerror = function () {
      if (im.naturalWidth) imgs[i] = im;
      carregados++;
      var alvo = Math.min(ordem.length, 30);
      pct.textContent = Math.min(100, Math.round(carregados / alvo * 100)) + "%";
      if (carregados >= alvo) pct.style.opacity = 0;
      if (i === atual || !imgs[atual]) desenha();
      proximo();
    };
    im.src = PASTA + String(i + 1).padStart(3, "0") + ".webp";
  }
  function comeca() { if (comecou) return; comecou = true; for (var k = 0; k < 4; k++) proximo(); }
  new IntersectionObserver(function (es) { if (es[0].isIntersecting) comeca(); }, { rootMargin: "150% 0px" }).observe(sec);

  /* ---------- desenho ---------- */
  var W = 0, H = 0, atual = 0, zoom = 1;
  function medidas() {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    W = cena.clientWidth; H = cena.clientHeight;
    tela.width = W * dpr; tela.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = "high";
    aneis.redim(); posicionaCards(); desenha();
  }
  function caixa() {
    var r = 16 / 9, w, h;
    if (W / H > r) { w = W; h = W / r; } else { h = H; w = H * r; }
    if (celular) { w = W * 1.35; h = w / r; }
    w *= zoom; h *= zoom;
    return { x: (W - w) / 2, y: (H - h) / 2 - (celular ? H * .06 : 0), w: w, h: h };
  }
  function perto(i) { for (var d = 0; d < N; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; } return null; }
  function esfuma(c) {   // as bordas do quadro somem no fundo
    [["x", c.x, c.w * .12], ["x", c.x + c.w, -c.w * .12], ["y", c.y, c.h * .2], ["y", c.y + c.h, -c.h * .2]].forEach(function (l) {
      var a = l[1], s = l[2], g = l[0] === "x" ? ctx.createLinearGradient(a, 0, a + s, 0) : ctx.createLinearGradient(0, a, 0, a + s);
      g.addColorStop(0, "rgba(11,8,7,1)"); g.addColorStop(1, "rgba(11,8,7,0)");
      ctx.fillStyle = g;
      if (l[0] === "x") ctx.fillRect(Math.min(a, a + s), c.y, Math.abs(s), c.h); else ctx.fillRect(c.x, Math.min(a, a + s), c.w, Math.abs(s));
    });
  }
  function desenha() {
    var im = imgs[atual] || perto(atual);
    ctx.clearRect(0, 0, W, H);
    if (!im) return;
    var c = caixa();
    ctx.drawImage(im, c.x, c.y, c.w, c.h);
    esfuma(c); linhas(c);
  }

  /* ---------- linhas e cards ---------- */
  var vis = PECAS.map(function () { return 0; });
  function linhas(c) {
    var s = "", base = cena.getBoundingClientRect();
    PECAS.forEach(function (p, i) {
      var a = vis[i], card = cards[i];
      card.style.opacity = a; card.style.transform = "translateY(" + (1 - a) * 14 + "px)";
      if (a < .01) return;
      var px = c.x + p.x * c.w, py = c.y + p.y * c.h, r = card.getBoundingClientRect();
      var cy = r.top - base.top + (celular ? 0 : 26), cx, d;
      if (celular) {
        cx = Math.min(Math.max(px, r.left - base.left + 20), r.right - base.left - 20);
        d = "M" + px + "," + py + " L" + px + "," + (cy - 18) + " L" + cx + "," + (cy - 18) + " L" + cx + "," + cy;
      } else {
        cx = p.lado === "e" ? r.right - base.left : r.left - base.left;
        d = "M" + px + "," + py + " L" + (px + (cx - px) * .55) + "," + cy + " L" + cx + "," + cy;
      }
      s += '<path d="' + d + '" stroke-dasharray="2000" stroke-dashoffset="' + 2000 * (1 - a) + '"/>' +
           '<circle class="h" cx="' + px + '" cy="' + py + '" r="' + (10 + 4 * a) + '" opacity="' + a + '"/><circle class="p" cx="' + px + '" cy="' + py + '" r="3.5" opacity="' + a + '"/>';
    });
    svg.innerHTML = s;
  }
  function posicionaCards() {
    if (celular) return;
    ["e", "d"].forEach(function (lado) {
      PECAS.map(function (p, i) { return [p, i]; }).filter(function (x) { return x[0].lado === lado; }).forEach(function (x, k) {
        var card = cards[x[1]];
        card.style.top = (16 + k * 19) + "%";
        card.style[lado === "e" ? "left" : "right"] = "clamp(16px,3vw,48px)";
      });
    });
  }

  /* ---------- anéis de vidro (Three.js) ---------- */
  var aneis = (function () {
    var nada = { redim: function () {}, set: function () {} };
    if (!window.THREE) return nada;
    var ren;
    try { ren = new THREE.WebGLRenderer({ canvas: document.getElementById("rn-aneis"), alpha: true, antialias: true }); } catch (e) { return nada; }
    var cenaGL = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 100), grupo = new THREE.Group();
    cam.position.z = 10; cenaGL.add(grupo);
    function mat(cor, forca) {
      return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { cor: { value: new THREE.Color(cor) }, forca: { value: forca }, alfa: { value: 1 } },
        vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
        fragmentShader: "uniform vec3 cor; uniform float forca; uniform float alfa; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.2); gl_FragColor=vec4(cor*(.25+f*1.6)*forca,(0.12+f*.75)*alfa*forca); }"
      });
    }
    var lista = [[2.2, .012, "#ffe7d2", .9], [3.1, .02, "#ff8a4a", .7], [4.2, .008, "#ffe7d2", .6], [1.3, .05, "#ffb37a", .55], [5.4, .006, "#ffcfa8", .4]];
    var meshes = lista.map(function (l, k) {
      var m = new THREE.Mesh(new THREE.TorusGeometry(l[0], l[1], 24, 220), mat(l[2], l[3]));
      m.userData.k = k; grupo.add(m); return m;
    });
    var mouse = { x: 0, y: 0 }, p = 0, alfa = 1, visivel = false;
    addEventListener("pointermove", function (e) { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
    new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; }).observe(cena);
    function redim() {
      var w = cena.clientWidth, h = cena.clientHeight;
      ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      grupo.position.x = w / h > 1 ? .6 : 0; grupo.scale.setScalar(w / h > 1 ? 1 : .55);
    }
    function quadro(t) {
      if (visivel) {
        var s = t / 1000;
        grupo.rotation.x = .35 + p * 1.4 + mouse.y * .25;
        grupo.rotation.y = -.5 + p * 2.2 + mouse.x * .35;
        meshes.forEach(function (m) {
          var k = m.userData.k;
          m.rotation.z = s * (.05 + k * .02) * (k % 2 ? -1 : 1);
          m.position.z = Math.sin(p * Math.PI) * (k - 2) * 1.2;
          m.scale.setScalar(1 + p * (.25 + k * .12));
          m.material.uniforms.alfa.value = alfa;
        });
        ren.render(cenaGL, cam);
      }
      if (!reduz) requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
    return { redim: redim, set: function (np, na) { p = np; alfa = na; if (reduz) ren.render(cenaGL, cam); } };
  })();

  /* ---------- rolagem ---------- */
  gsap.registerPlugin(ScrollTrigger);
  if (!reduz && window.Lenis) {
    var lenis = new Lenis({ lerp: .085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href"), alvo = id.length > 1 && document.querySelector(id);
        if (alvo) { e.preventDefault(); lenis.scrollTo(alvo, { duration: 1.4, offset: 0 }); }
      });
    });
  }
  function faixa(p, a, b) { return Math.min(1, Math.max(0, (p - a) / (b - a))); }
  function sino(p, a, b, m) { m = m || .25; var t = faixa(p, a, b); return Math.min(1, t / m, (1 - t) / m); }
  var el = function (id) { return document.getElementById(id); };
  var capa = el("rn-capa"), b1 = el("rn-b1"), b2 = el("rn-b2"), b3 = el("rn-b3"), b4 = el("rn-b4"), pal = el("rn-palavras");
  var V0 = .05, V1 = .80;
  function atualiza(p) {
    var f = Math.round(faixa(p, V0, V1) * (N - 1));
    var z = 1 - .24 * Math.pow(faixa(p, .78, .86), 1.4) * (celular ? .4 : 1);
    var mudou = f !== atual || Math.abs(z - zoom) > .0005;
    atual = f; zoom = z;
    var c1 = faixa(p, 0, .06);
    capa.style.opacity = 1 - c1; capa.style.transform = "translateY(" + (-c1 * 60) + "px)";
    var a1 = sino(p, .07, .22), a2 = sino(p, .10, .25), a3 = sino(p, .22, .36), a4 = sino(p, .37, .56);
    b1.style.opacity = a1; b1.style.transform = "translateX(" + (1 - a1) * -40 + "px)";
    b2.style.opacity = a2; b2.style.transform = "translateX(" + (1 - a2) * 40 + "px)";
    b3.style.opacity = a3; b3.style.transform = "translate(-50%," + (1 - a3) * 24 + "px)";
    b4.style.opacity = a4; b4.style.transform = "translate(-50%," + (1 - a4) * 24 + "px)";
    pal.style.opacity = sino(p, .06, .78, .08) * .9;
    var H0 = .84, H1 = .98;
    PECAS.forEach(function (_, i) {
      if (celular) {
        var fatia = (H1 - H0 + .04) / PECAS.length, a = H0 - .02 + i * fatia;
        vis[i] = sino(p, a, a + fatia, .3);
        if (i === PECAS.length - 1 && p > a + fatia * .5) vis[i] = 1;
      } else { var a0 = H0 + i * (H1 - H0) / PECAS.length; vis[i] = faixa(p, a0, a0 + .02); }
    });
    aneis.set(faixa(p, 0, V1), 1 - faixa(p, .80, .86) * .75);
    if (mudou || p > .8) desenha();
  }
  ScrollTrigger.create({ trigger: "#rn-palco", start: "top top", end: "bottom bottom", scrub: true, onUpdate: function (s) { atualiza(s.progress); } });
  gsap.utils.toArray(".rn-lista li").forEach(function (li) {
    gsap.from(li, { y: 40, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: li, start: "top 92%" } });
  });
  gsap.from(".rn-fim .rn-in", { y: 60, opacity: 0, scale: .94, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: ".rn-fim", start: "top 70%" } });
  addEventListener("resize", function () { medidas(); ScrollTrigger.refresh(); });
  addEventListener("load", function () { ScrollTrigger.refresh(); });
  medidas(); atualiza(0);
})();
