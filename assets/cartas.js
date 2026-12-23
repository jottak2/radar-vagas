/* Cartelas das vagas em 3D (referência: guia de Roma).
   A do meio mostra a vaga inteira; as que já passaram viram figurinhas do samurai com luz neon.
   Setas, teclado, arrastar e clique na cartela de lado navegam. O mouse inclina o palco (paralaxe). */
(function () {
  var atual = 0, cartas = [];
  var $ = function (id) { return document.getElementById(id); };
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function medidas() {
    var w = Math.min(560, innerWidth * .84, innerHeight * .62);
    return { w: w, perto: w * (innerWidth < 700 ? .6 : .8), passo: w * (innerWidth < 700 ? .16 : .38) };
  }
  function posiciona() {
    var m = medidas();
    cartas.forEach(function (c, i) {
      var d = i - atual, ad = Math.abs(d), sn = d < 0 ? -1 : 1;
      var limite = innerWidth < 700 ? 2 : 4;
      c.classList.toggle("centro", d === 0);
      c.classList.toggle("passou", d < 0);
      c.classList.toggle("vem", d > 0);
      c.classList.toggle("longe", ad > limite);
      c.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      c.inert = d !== 0;
      var x = ad === 0 ? 0 : sn * (m.perto + (ad - 1) * m.passo);
      var rot = ad === 0 ? 0 : -sn * (22 + (ad - 1) * 5);
      var z = -ad * 110 - (ad ? 60 : 0), s = ad === 0 ? 1 : .9 - Math.min(ad - 1, 3) * .04;
      c.style.transform = "translate3d(" + x.toFixed(1) + "px,0," + z + "px) rotateY(" + rot + "deg) scale(" + s.toFixed(3) + ")";
      c.style.zIndex = 100 - ad;
    });
    var v = (window.__listaVagas || [])[atual];
    $("c-titulo").textContent = v ? v.vaga : "—";
    $("c-pos").textContent = cartas.length ? String(atual + 1).padStart(2, "0") + " / " + String(cartas.length).padStart(2, "0") + (v ? " · " + v.empresa : "") : "";
    $("c-mini").src = "assets/samurai/fig/" + (atual % 8 + 1) + ".webp";
    $("c-ant").disabled = atual <= 0; $("c-prox").disabled = atual >= cartas.length - 1;
    var pontos = $("c-pontos"), n = cartas.length, ini = Math.max(0, Math.min(atual - 3, n - 7)), html = "";
    for (var k = ini; k < Math.min(n, ini + 7); k++) html += '<i class="' + (k === atual ? "on" : "") + '"></i>';
    pontos.innerHTML = html;
  }
  function vai(i) { atual = Math.max(0, Math.min(cartas.length - 1, i)); posiciona(); }
  window.cartasAtualiza = function () {
    cartas = [].slice.call(document.querySelectorAll("#grid .carta"));
    atual = Math.max(0, Math.min(atual, cartas.length - 1));
    posiciona();
  };
  document.addEventListener("DOMContentLoaded", function () {
    var grid = $("grid"), palco = $("palco-cartas"), sec = $("vagas");
    $("c-ant").addEventListener("click", function () { vai(atual - 1); });
    $("c-prox").addEventListener("click", function () { vai(atual + 1); });
    grid.addEventListener("click", function (e) {
      var c = e.target.closest(".carta"); if (!c || c.classList.contains("centro")) return;
      e.preventDefault(); vai(cartas.indexOf(c));
    });
    document.querySelectorAll(".cartas-filtros .filter").forEach(function (b) { b.addEventListener("click", function () { atual = 0; window.cartasAtualiza(); }); });
    $("busca").addEventListener("input", function () { atual = 0; window.cartasAtualiza(); });
    addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea")) return;
      var r = sec.getBoundingClientRect(); if (r.top > innerHeight * .6 || r.bottom < innerHeight * .4) return;
      if (e.key === "ArrowLeft") { vai(atual - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { vai(atual + 1); e.preventDefault(); }
    });
    // arrastar para os lados (celular e mouse)
    var x0 = null, y0 = 0;
    palco.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
    palco.addEventListener("pointerup", function (e) {
      if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) vai(atual + (dx < 0 ? 1 : -1));
    });
    // paralaxe com o mouse: o palco inclina e as figurinhas andam ao contrário
    if (!reduz) palco.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = palco.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      palco.style.setProperty("--ry", (px * 7).toFixed(2) + "deg"); palco.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg");
      palco.style.setProperty("--fx", (-px * 18).toFixed(1) + "px"); palco.style.setProperty("--fy", (-py * 12).toFixed(1) + "px");
    });
    palco.addEventListener("pointerleave", function () { ["--ry", "--rx", "--fx", "--fy"].forEach(function (k) { palco.style.removeProperty(k); }); });
    addEventListener("resize", posiciona);
    if (window.cartasAtualiza) window.cartasAtualiza();
  });
})();
