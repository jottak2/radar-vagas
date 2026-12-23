/* Capa do samurai banana: a rolagem conduz a entrada e o kata (quadros 0–150);
   quando ele cruza as espadas e começa a respirar, o trecho final roda em loop (vai e volta). */
(function () {
  var hero = document.getElementById("hero"), tela = document.getElementById("sam-tela");
  if (!hero || !tela) return;
  var ctx = tela.getContext("2d");
  var base = document.querySelector(".samurai .hero-base"), sombra = document.querySelector(".sam-sombra");
  var hint = document.getElementById("scroll-hint");
  var N = 192, INI = 10, FIM_ROLAGEM = 150, P_KATA = 0.62;   // até 62% da capa: rolagem conduz o vídeo
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var retrato = innerWidth / innerHeight < 0.9;
  var telaGrande = innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 2100;   // monitor grande: quadros em 2560
  var pasta = "assets/samurai/" + (retrato ? "p" : (telaGrande ? "h" : "g")) + "/";
  var imgs = new Array(N), dpr = 1, W = 0, H = 0;

  function carrega(i) {
    return new Promise(function (ok) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () { imgs[i] = im; if (i === alvo()) pede(); ok(); };
      im.onerror = ok; im.src = pasta + String(i + 1).padStart(3, "0") + ".webp";
    });
  }
  // ordem: o primeiro quadro, depois o loop da respiração, depois o resto
  var ordem = [INI]; for (var k = FIM_ROLAGEM; k < N; k++) ordem.push(k);
  for (k = INI + 1; k < FIM_ROLAGEM; k++) ordem.push(k); for (k = 0; k < INI; k++) ordem.push(k);
  var pos = 0;
  function fila() { if (pos >= ordem.length) return Promise.resolve(); var i = ordem[pos++]; return carrega(i).then(fila); }
  fila(); fila(); fila(); fila();

  function ajusta() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = tela.clientWidth; H = tela.clientHeight; tela.width = W * dpr; tela.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ultimo = -1; pede();
  }
  function progresso() {
    var total = hero.offsetHeight - innerHeight;
    return Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / (total || 1)));
  }
  var t0 = performance.now(), noLoop = false;
  function alvo() {
    var p = reduz ? 1 : progresso();
    if (p < P_KATA) { noLoop = false; return Math.round(INI + (FIM_ROLAGEM - INI) * (p / P_KATA)); }
    if (!noLoop) { noLoop = true; t0 = performance.now(); }
    // respiração: vai e volta entre o quadro 150 e o 191, a 24 quadros por segundo
    var L = N - 1 - FIM_ROLAGEM, f = Math.floor((performance.now() - t0) / 1000 * 24) % (2 * L);
    return FIM_ROLAGEM + (f <= L ? f : 2 * L - f);
  }
  function perto(i) { for (var d = 0; d < N; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; } return null; }
  var ultimo = -1, pendente = false;
  function pede() { if (!pendente) { pendente = true; requestAnimationFrame(desenha); } }
  function desenha() {
    pendente = false;
    var p = reduz ? 1 : progresso(), i = alvo(), im = imgs[i] || perto(i);
    if (im && i !== ultimo) {
      var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); if (imgs[i]) ultimo = i;
    }
    // o painel com a planilha e os números aparece quando ele cruza as espadas
    var b = Math.max(0, Math.min(1, (p - P_KATA + 0.04) / 0.14)), e = 1 - Math.pow(1 - b, 3);
    if (base) { base.style.opacity = e; base.style.transform = "translateY(" + (30 * (1 - e)) + "px)"; base.classList.toggle("vis", e > 0.5); }
    if (sombra) sombra.style.opacity = e;
    if (hint) hint.style.opacity = p > 0.03 ? 0 : 1;
    // em loop: continua animando enquanto a capa está na tela
    var r = hero.getBoundingClientRect();
    if (noLoop && r.bottom > 0 && r.top < innerHeight && !document.hidden) pede();
  }
  addEventListener("scroll", pede, { passive: true });
  addEventListener("resize", ajusta);
  document.addEventListener("visibilitychange", pede);
  ajusta();
})();
