/* Seção do jogo: o controle chega desmontado e se monta conforme a rolagem (quadros 1–72).
   Montado, ele acende e o clique abre o Skate na rua. */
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
    if (im && i !== ultimo) {
      ctx.clearRect(0, 0, W, H);
      var s = Math.min(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); if (imgs[i]) ultimo = i;
    }
    var pronto = i >= MONTADO;
    sec.classList.toggle("pronto", pronto);
    alvo.tabIndex = pronto ? 0 : -1;
    sec.style.setProperty("--jc-p", Math.min(1, p / P_FIM).toFixed(3));
  }
  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", ajusta);
  ajusta();
})();
