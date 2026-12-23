/* Paralaxe das seções (referência do cardápio de hambúrguer):
   - data-desliza="esquerda|direita|baixo": o bloco entra deslizando conforme a seção aparece
   - data-par="n": a camada anda mais devagar (n>0) ou mais rápido (n<0) que a rolagem
   - data-zoom="1.2": imagem levemente ampliada para a paralaxe não mostrar borda */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var desl = [].slice.call(document.querySelectorAll("[data-desliza]"));
  var par = [].slice.call(document.querySelectorAll("[data-par]"));
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
  desl.forEach(function (el) { el.style.willChange = "transform, opacity"; });
  par.forEach(function (el) { el.style.willChange = "transform"; });
  var pend = false;
  function quadro() {
    pend = false;
    var vh = innerHeight;
    desl.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > vh * 1.2 || r.bottom < -vh * .2) return;
      var atraso = parseFloat(el.getAttribute("data-atraso") || 0);
      var p = ease(clamp((vh - r.top) / (vh * .75) - atraso));
      var d = el.getAttribute("data-desliza"), q = 1 - p;
      var t = d === "esquerda" ? "translate3d(" + (-q * 18) + "vw,0,0)"
            : d === "direita" ? "translate3d(" + (q * 18) + "vw,0,0)"
            : "translate3d(0," + (q * 70) + "px,0)";
      el.style.transform = t; el.style.opacity = (.15 + .85 * p).toFixed(3);
    });
    par.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > vh * 1.3 || r.bottom < -vh * .3) return;
      var meio = (r.top + r.height / 2 - vh / 2) / vh;      // -1 (acima) .. 1 (abaixo)
      var n = parseFloat(el.getAttribute("data-par")), z = el.getAttribute("data-zoom");
      el.style.transform = "translate3d(0," + (meio * n * 100).toFixed(2) + "px,0)" + (z ? " scale(" + z + ")" : "");
    });
  }
  function pede() { if (!pend) { pend = true; requestAnimationFrame(quadro); } }
  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", pede); pede();
})();
