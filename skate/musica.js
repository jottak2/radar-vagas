/* Trilha do rolê: Toxicity (System Of A Down) pelo player oficial do Spotify (iFrame API), em loop.
   A caixinha em pixel art (vermelha) mostra o disco girando, as bolhas de cromo se mexendo,
   a barra em blocos e o tempo. Começa quando a pessoa entra no jogo.
   Quem está logado no Spotify no navegador ouve a faixa inteira; sem login, o Spotify toca uma prévia. */
{
const URI = 'spotify:track:0snQkGI5qnAmohLE7jTsTn';
let ctl = null, pronto = false, tocando = false, musOn = true, ini = false, quer = false, dur = 219000, pos = 0, pos_t = 0;
try { musOn = localStorage.getItem('snr-mus') !== '0' } catch (e) {}
const $ = id => document.getElementById(id), fx = $('faixa');
const setFx = t => { if (fx) fx.textContent = t };
const mm = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') };

/* ---------- barra em blocos ---------- */
const barra = $('pxBarra'), N = 24;
for (let i = 0; i < N; i++) barra.appendChild(document.createElement('i'));
function desenhaTempo() {
  const p = tocando ? Math.min(dur, pos + (performance.now() - pos_t)) : pos;
  const k = Math.round(dur ? p / dur * N : 0);
  [...barra.children].forEach((b, i) => b.classList.toggle('on', i < k));
  $('pTempo').firstChild.nodeValue = mm(p);
  $('pTotal').textContent = mm(dur);
}

/* ---------- ícones em pixel ---------- */
function bitmap(cv, linhas, cor) {
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = cor;
  linhas.forEach((l, y) => [...l].forEach((ch, x) => { if (ch === '#') c.fillRect(x, y, 1, 1) }));
}
const PLAY = ['..........', '..#.......', '..##......', '..###.....', '..####....', '..####....', '..###.....', '..##......', '..#.......', '..........'];
const PAUSE = ['..........', '.##..##...', '.##..##...', '.##..##...', '.##..##...', '.##..##...', '.##..##...', '.##..##...', '.##..##...', '..........'];
const REC = ['..........', '...####...', '..#....#..', '.#.......#', '.#..#.....', '.#.##.....', '.####.....', '..........', '..........', '..........'];
const ico = () => bitmap($('icPP'), tocando ? PAUSE : PLAY, '#fff');
bitmap($('icRec'), REC, '#fff'); ico();
/* capinha: um skate em pixel art (desenho próprio) */
bitmap($('pxCapa'), [
  '................', '................', '................', '................',
  '................', '..############..', '.##############.', '.#############..',
  '..############..', '...#........#...', '..###......###..', '..###......###..',
<<<<<<< HEAD
  '................', '................', '................', '................'], '#e9e3d3');
=======
  '................', '................', '................', '................'], '#2b2b2b');
>>>>>>> a741f24ef4dd76a94fcce2973bffaa23140d75e8

/* ---------- letreiro de pontos rolando ---------- */
const let_ = $('pxLetreiro'); const TXT = let_.textContent + '   ';
let li = 0; setInterval(() => { li = (li + 1) % TXT.length; let_.textContent = (TXT.slice(li) + TXT.slice(0, li)).repeat(2) }, 260);

/* ---------- disco + bolhas de cromo (metaballs) em 64x64 ---------- */
const cv = $('pxDisco'), g = cv.getContext('2d'), W = 64, H = 64, img = g.createImageData(W, H);
const bolhas = [0, 1, 2, 3, 4, 5].map(i => ({ a: i * 1.05, r: 2.2 + (i % 3) * .9, v: .45 + i * .11, o: 6 + (i % 3) * 3 }));
let giro = 0, t0 = performance.now();
function px(x, y, r, gg, b) { const k = (y * W + x) * 4; img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255 }
function quadro(agora) {
  const dt = Math.min(.1, (agora - t0) / 1000); t0 = agora;
  if (tocando) giro += dt * 3.4;
  const cx = 30, cy = 31;
  // centros das bolhas (orbitam devagar em volta do disco, mais rápido quando toca)
  const vel = tocando ? 1 : .35;
  const bs = bolhas.map((b, i) => { b.a += dt * b.v * vel; return { x: 47 + Math.cos(b.a) * b.o * .7, y: 46 + Math.sin(b.a * 1.3) * b.o * .55, r: b.r } });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // fundo: grade de pontos (alto-falante)
    let r = 22, gg = 17, b = 18;
    if ((x % 3 === 1) && (y % 3 === 1)) { r = 40; gg = 32; b = 33 }
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d < 25) {                                    // vinil
      const sulco = Math.floor(d) % 3 === 0;
      r = gg = b = sulco ? 30 : 14;
      const ang = Math.atan2(dy, dx) - giro, brilho = Math.max(0, Math.cos(ang * 2)) ** 6;
      if (d > 9) { const k = brilho * 70; r += k; gg += k * .7; b += k * .7 }
<<<<<<< HEAD
      if (d < 9) { r = 242; gg = 194; b = 48; if (d < 7 && Math.cos(ang) > .85) { r = 255; gg = 236; b = 160 } }   // selo amarelo
=======
      if (d < 9) { r = 217; gg = 177; b = 59; if (d < 7 && Math.cos(ang) > .85) { r = 255; gg = 236; b = 170 } }   // selo amarelo
>>>>>>> a741f24ef4dd76a94fcce2973bffaa23140d75e8
      if (d < 1.6) { r = 10; gg = 8; b = 9 }
    }
    // bolhas de cromo
    let f = 0, nx = 0, ny = 0;
    for (const q of bs) { const ex = x - q.x, ey = y - q.y, dd = ex * ex + ey * ey + .01, c = q.r * q.r / dd; f += c; nx += ex * c / Math.sqrt(dd); ny += ey * c / Math.sqrt(dd) }
    if (f > 1) {
      const l = Math.hypot(nx, ny) || 1, sh = (-nx / l * .6 - ny / l * .8 + 1) / 2;     // luz de cima à esquerda
      const n = Math.max(0, Math.min(1, sh)), lv = n > .86 ? 255 : n > .6 ? 205 : n > .35 ? 140 : n > .15 ? 85 : 45;
      r = lv; gg = lv; b = Math.min(255, lv + 12);
      if (f < 1.25) { r = Math.max(r - 40, 30); gg = r; b = r + 8 }                   // contorno
    }
    px(x, y, r, gg, b);
  }
  g.putImageData(img, 0, 0);
  desenhaTempo();
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);

/* ---------- Spotify ---------- */
window.onSpotifyIframeApiReady = API => {
  API.createController($('sp'), { uri: URI, width: '100%', height: 80, theme: 'dark' }, c => {
    ctl = c;
    c.addListener('ready', () => { pronto = true; if (quer) c.play() });
    c.addListener('playback_update', e => {
      const d = e.data; tocando = !d.isPaused; dur = d.duration || dur; pos = d.position || 0; pos_t = performance.now(); ico();
      if (!d.isPaused) { setFx('Tocando agora no Spotify'); document.querySelector('.sp').classList.remove('chama') }
      if (tocando !== window.__tocAnt) { window.__tocAnt = tocando; volta() }
      if (d.duration && pos >= d.duration - 400 && musOn) { c.seek(0); c.resume() }   /* acabou: volta pro começo */
    });
  });
};
const sc = document.createElement('script'); sc.src = 'https://open.spotify.com/embed/iframe-api/v1'; sc.async = true; document.head.appendChild(sc);
/* depois de clicar na caixinha, o teclado volta pro jogo (senão os controles param) */
function volta() {
  const j = document.getElementById('jogo'); if (!j) return;
  /* o Spotify às vezes puxa o foco logo depois do comando: devolve ao jogo algumas vezes */
  [0, 120, 350, 800].forEach(t => setTimeout(() => { try { j.focus(); j.contentWindow && j.contentWindow.focus() } catch (e) {} }, t));
}
const caixa = document.querySelector('.pxcard');
/* clicar nos botões não tira o foco do jogo (o teclado continua no jogo) */
caixa.addEventListener('mousedown', e => { if (e.target.closest('button') && document.getElementById('jogo')) e.preventDefault() });
caixa.addEventListener('click', e => { if (e.target.closest('button')) volta() });
/* vigia: se o player do Spotify pegar o foco sozinho (ao começar a tocar), o teclado volta pro jogo.
   Só não volta quando a pessoa clicou de propósito no player do Spotify. */
let cliqueSpotify = 0;
document.querySelector('.sp').addEventListener('pointerenter', () => { cliqueSpotify = performance.now() + 4000 });
document.querySelector('.sp').addEventListener('pointerleave', () => { cliqueSpotify = performance.now() + 600 });
setInterval(() => {
  const a = document.activeElement, j = document.getElementById('jogo');
  if (!j || !a || a.tagName !== 'IFRAME' || a === j) return;
  if (performance.now() < cliqueSpotify) return;
  try { j.focus(); j.contentWindow && j.contentWindow.focus() } catch (e) {}
}, 200);
function confere() { setTimeout(() => { if (!tocando && musOn) { setFx('Toque uma vez no play do Spotify aqui embaixo'); document.querySelector('.sp').classList.add('chama') } }, 2200) }
function tocar() { if (!musOn) return; quer = true; if (ctl && pronto) { ctl.play(); confere() } }
$('bPP').addEventListener('click', () => { ini = true; if (!ctl || !pronto) { quer = true; return } if (tocando) ctl.pause(); else { pos > 0 ? ctl.resume() : ctl.play(); confere() } });
$('bRec').addEventListener('click', () => { if (ctl && pronto) { ctl.seek(0); ctl.resume() } });
const bMus = $('bMus');
const musTxt = () => { bMus.classList.toggle('on', musOn); bMus.title = musOn ? 'Música ligada (clique para desligar)' : 'Música desligada (clique para ligar)' };
musTxt();
bMus.addEventListener('click', () => { musOn = !musOn; ini = true; try { localStorage.setItem('snr-mus', musOn ? '1' : '0') } catch (e) {} musTxt(); if (musOn) tocar(); else { if (ctl && pronto) ctl.pause(); setFx('Música desligada') } });
/* o jogo avisa quando o rolê roda ou para: a música acompanha */
let pausouPeloJogo = false;
addEventListener('message', ev => {
  const d = ev.data; if (!d || d.snr !== 'estado' || !ctl || !pronto) return;
  if (d.v === 'JOGANDO' || d.v === 'MORTO') {
    if (musOn && !tocando && (pausouPeloJogo || !ini)) { ini = true; pausouPeloJogo = false; pos > 0 ? ctl.resume() : ctl.play(); confere() }
  } else if (tocando) { pausouPeloJogo = true; ctl.pause(); setFx('Pausada junto com o jogo') }
});
/* o jogo roda num iframe: quando a pessoa clica nele, a música começa */
function entrou() { if (!ini && musOn) { ini = true; tocar() } }
document.addEventListener('pointerdown', e => { if (e.target.closest('.game')) entrou() });
addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a && a.id === 'jogo') entrou() }, 0));
}
