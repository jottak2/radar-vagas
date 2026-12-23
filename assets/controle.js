/* Seção do jogo: o controle chega desmontado e se monta conforme a rolagem (quadros 1–72).
   Montado, ele acende, gira em 3D com o mouse por cima (ou arrastando no celular) e o clique abre o Skate na rua. */
(function () {
  var sec = document.getElementById("jogo"), tela = document.getElementById("jc-tela");
  if (!sec || !tela) return;
  var ctx = tela.getContext("2d"), alvo = document.getElementById("jc-alvo");
  var N = 72, MONTADO = 59, P_FIM = .78, imgs = new Array(N), W = 0, H = 0, ultimo = -1, pend = false;
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function carrega(i) {
    return new Promise(function (ok) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () { imgs[i] = im; ok(); pede(); }; im.onerror = ok;
      im.src = "assets/controle/" + String(i + 1).padStart(2, "0") + ".webp";
    });
  }
  var comecou = false;
  function comeca() {  // só baixa os quadros quando a seção estiver perto
    if (comecou) return; comecou = true;
    var ordem = [0, N - 1]; for (var k = 1; k < N - 1; k++) ordem.push(k);
    var pos = 0; function fila() { if (pos >= ordem.length) return; carrega(ordem[pos++]).then(fila); }
    fila(); fila(); fila();
  }
  new IntersectionObserver(function (e) { if (e[0].isIntersecting) comeca(); }, { rootMargin: "100% 0px" }).observe(sec);
  function ajusta() {
    var dpr = Math.min(devicePixelRatio || 1, 2); W = tela.clientWidth; H = tela.clientHeight;
    tela.width = W * dpr; tela.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ultimo = -1; pede();
  }
  function progresso() { var r = sec.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / ((r.height - innerHeight) || 1))); }
  function perto(i) { for (var d = 0; d < N; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; } return null; }
  function pede() { if (!pend) { pend = true; requestAnimationFrame(desenha); } }
  function desenha() {
    pend = false;
    var p = reduz ? 1 : progresso(), i = Math.min(N - 1, Math.round(Math.min(1, p / P_FIM) * (N - 1)));
    var im = imgs[i] || perto(i);
    if (i >= MONTADO) carregaGiro();
    if (girando && i >= MONTADO) im = null;
    if (im && i !== ultimo) {
      ctx.clearRect(0, 0, W, H);
      var s = Math.min(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); if (imgs[i]) ultimo = i;
    }
    var pronto = i >= MONTADO;
    if (!pronto) { sobre = false; arrastando = false; }
    sec.classList.toggle("pronto", pronto);
    alvo.tabIndex = pronto ? 0 : -1;
    sec.style.setProperty("--jc-p", Math.min(1, p / P_FIM).toFixed(3));
  }
  /* ---- giro 3D: 48 quadros de uma volta completa ---- */
  var G = 48, gimgs = new Array(G), giroCarregado = false, ang = 0, vel = 0, sobre = false, girando = false, tAnt = 0;
  function carregaGiro() {
    if (giroCarregado) return; giroCarregado = true;
    var k = 0; function fila() { if (k >= G) return; var i = k++, im = new Image(); im.decoding = "async";
      im.onload = function () { gimgs[i] = im; fila(); }; im.onerror = fila;
      im.src = "assets/controle/giro/" + String(i + 1).padStart(2, "0") + ".webp"; }
    fila(); fila();
  }
  function quadroGiro() {
    var i = ((Math.round(ang * G) % G) + G) % G;
    for (var d = 0; d < G; d++) { var im = gimgs[(i + d) % G] || gimgs[(i - d + G) % G]; if (im) return im; } return null;
  }
  function animaGiro(t) {
    var dt = Math.min(.05, (t - (tAnt || t)) / 1000); tAnt = t;
    if (sobre) vel += (.32 - vel) * Math.min(1, dt * 4);           // acelera até ~1 volta a cada 3 s
    else {                                                             // solta: volta de frente pelo caminho mais curto
      var alvoA = Math.round(ang), dif = alvoA - ang;
      vel = dif * 4; if (Math.abs(dif) < .004) { ang = alvoA; vel = 0; }
    }
    if (!arrastando) ang += vel * dt;
    pinta();
    if (sobre || arrastando || Math.abs(ang - Math.round(ang)) > .002) requestAnimationFrame(animaGiro);
    else { girando = false; tAnt = 0; ang = 0; ultimo = -1; pede(); }
  }
  function pinta() {
    var im = quadroGiro(); if (!im) return;
    ctx.clearRect(0, 0, W, H);
    var s = Math.min(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); ultimo = -2;
  }
  function liga() { if (!girando) { girando = true; requestAnimationFrame(animaGiro); } }
  var arrastando = false, x0 = 0, a0 = 0, moveu = false;
  alvo.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && sec.classList.contains("pronto") && !reduz) { sobre = true; liga(); } });
  alvo.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") sobre = false; });
  alvo.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" || !sec.classList.contains("pronto")) return;
    arrastando = true; moveu = false; x0 = e.clientX; a0 = ang; liga();
  });
  addEventListener("pointermove", function (e) {
    if (!arrastando) return; var dx = e.clientX - x0; if (Math.abs(dx) > 8) moveu = true;
    ang = a0 - dx / Math.max(260, W * .7);
  }, { passive: true });
  addEventListener("pointerup", function () { arrastando = false; });
  addEventListener("pointercancel", function () { arrastando = false; });
  alvo.addEventListener("click", function (e) { if (moveu) { e.preventDefault(); moveu = false; } });
  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", ajusta);
  ajusta();
})();
