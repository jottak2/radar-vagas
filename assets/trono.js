/* Capa: o samurai banana sentado no trono, em loop.
   Escolhe o tamanho do vídeo pela tela e pausa quando a capa sai de vista. */
(function () {
  var v = document.getElementById("sam-video"), hero = document.getElementById("hero");
  var hint = document.getElementById("scroll-hint");
  if (!v || !hero) return;
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var retrato = innerWidth / innerHeight < 0.9;
  var nome = retrato ? "celular" : (innerWidth * dpr > 2100 ? "2560" : "1920");
  v.src = "assets/samurai/trono/" + nome + ".mp4";
  v.muted = true;
  function toca() { if (reduz) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? toca() : v.pause(); }); }).observe(hero);
  } else toca();
  document.addEventListener("visibilitychange", function () { document.hidden ? v.pause() : toca(); });
  if (hint) addEventListener("scroll", function () { hint.style.opacity = scrollY > 40 ? 0 : 1; }, { passive: true });
})();
