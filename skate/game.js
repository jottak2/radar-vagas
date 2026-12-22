/* Skate na rua — versão realista: arte em alta resolução (Blender + texturas procedurais), luz de fim de tarde,
   partículas e câmera na mão com ruído FastNoiseLite (MIT, Jordan Peck). Coordenadas lógicas 480×270. */
{
const cv=document.getElementById('c'),x=cv.getContext('2d');
const W=480,H=270,GY=246,PX=92,TW=960;
const R=(a,b)=>a+Math.random()*(b-a);

/* ---------- arte em alta resolução (arquivos em 2x/3x, desenhados em coordenadas lógicas) ---------- */
const IMG={},SC={trem:2,skatista:3,obstaculos:3,pombos:3,casas:2,muro:2,ceu:2,nuvens:2,longe:2,meio:2};
for(const n in SC){const im=new Image();im.decoding='async';im.onload=()=>{im.ok=true};im.src='img/'+n+'.webp?v=11';IMG[n]=im}
const ready=()=>Object.keys(SC).every(n=>IMG[n].ok);
const SKN={ride0:0,ride1:1,push0:2,push1:3,push2:4,push3:5,push4:6,push5:7,push6:8,push7:9,duck:10,air:11,flip0:12,flip1:12,flip2:12,fall:13,shape:14};
const spr=(n,dx,dy)=>x.drawImage(IMG.skatista,SKN[n]*420,0,420,330,dx,dy,140,110);
const OBF={cone:[0,18,24,32],tambor:[1,17,26,37],sacos:[2,7,42,25],cavalete:[3,8,44,22],caixote:[4,16,28,24],pombo:[0,9,22,11]};
let K=2;
/* camada em laço: posição arredondada no pixel da tela para não abrir costura entre as cópias */
function layer(n,f,y,ext=0){const img=IMG[n],tw=Math.round(TW*K),h=Math.round(img.height/SC[n]*K),o=Math.round(((((scroll*f+ext)%TW)+TW)%TW)*K),yy=Math.round(y*K);
  x.drawImage(img,-o,yy,tw,h);if(tw-o<cv.width)x.drawImage(img,tw-o,yy,tw,h)}
/* alta resolução: a tela interna acompanha o tamanho real do canvas (2x ou 3x das coordenadas lógicas) */
function fit(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;const k=Math.max(2,Math.min(3,Math.round((r.width||960)*d/W)));
  if(k!==K||cv.width!==W*k){K=k;cv.width=W*K;cv.height=H*K}x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high'}
fit();if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);else addEventListener('resize',fit);
function shadow(cx,w,a){x.save();x.globalAlpha=.55;sh0(cx-w*.35,w*1.5,a*.6);x.restore();sh0(cx,w,a)}
function sh0(cx,w,a){const g=x.createRadialGradient(cx,GY+1,0,cx,GY+1,w/2);g.addColorStop(0,'rgba(12,8,10,'+a+')');g.addColorStop(1,'rgba(12,8,10,0)');x.fillStyle=g;x.save();x.translate(cx,GY+1);x.scale(1,.16);x.translate(-cx,-(GY+1));x.beginPath();x.arc(cx,GY+1,w/2,0,7);x.fill();x.restore()}

/* ---------- estado ---------- */
let st='menu',prev='menu',spd,dist,ob,next,py,vy,ground,holdJ=false,holdT,duck=false,flipA,fr=0,deadT,shake,parts,lastM,dead,scroll=0,best=0;
let puffs=[],leaves=[],motes=[];
function reset(){spd=3.3;dist=0;ob=[];next=240;py=0;vy=0;ground=true;holdT=0;flipA=0;deadT=0;shake=0;parts=[];puffs=[];lastM=0;dead=null}
/* ruído coerente (FastNoiseLite): vento, câmera na mão e poeira mudam de forma suave e natural */
const NZ=window.FastNoiseLite?new FastNoiseLite(1337):null;if(NZ){NZ.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);NZ.SetFrequency(1)}
const nz=(a,b)=>NZ?NZ.GetNoise(a,b):Math.sin(a*2.1+b*1.3)*.5;
for(let i=0;i<34;i++)motes.push({x:R(0,W),y:R(20,200),s:R(.4,1.1),p:R(0,99)});
reset();
const MPX=12;

/* ---------- som ---------- */
let AC=null,mute=false;try{mute=localStorage.getItem('snr-mute')==='1'}catch(e){}
const bSom=document.getElementById('bSom');const somTxt=()=>bSom.textContent='Som: '+(mute?'desligado':'ligado');somTxt();
/* trilha: a pessoa escolhe uma música do próprio aparelho (nada é enviado) ou toca a trilha original do jogo,
   gerada aqui no navegador. O CD em meio-tom pulsa com o som de verdade (analisador de áudio). */
let AN=null,FD=null,MG=null,fonte=null,elA=null,gerada=null;
const fx=document.getElementById('faixa');const setFx=t=>{if(fx)fx.textContent=t};
function rotaMus(){au();if(!AC)return false;if(!AN){AN=AC.createAnalyser();AN.fftSize=512;AN.smoothingTimeConstant=.7;FD=new Uint8Array(AN.frequencyBinCount);MG=AC.createGain();MG.gain.value=mute?0:.9;MG.connect(AN);AN.connect(AC.destination)}return true}
function pararMus(){if(elA){elA.pause()}if(gerada){clearInterval(gerada.t);gerada=null}}
const inArq=document.getElementById('arq');
if(inArq)inArq.addEventListener('change',()=>{musIni=true;const f=inArq.files&&inArq.files[0];if(!f||!rotaMus())return;pararMus();
  if(!elA){elA=new Audio();elA.loop=true;fonte=AC.createMediaElementSource(elA);fonte.connect(MG)}
  elA.src=URL.createObjectURL(f);elA.play().catch(()=>{});setFx('Tocando: '+f.name.replace(/\.[^.]+$/,''))});
/* trilha original "Ladeira abaixo": skate punk instrumental, 168 bpm, Mi.
   intro com riff → verso com abafado (palm mute) → pré → refrão com solo → breakdown → refrão → volta pro verso. */
const NT=n=>440*Math.pow(2,(n-69)/12);let BUS=null,ECO=null,DIST=null,CAB=null;
function bus(){if(BUS)return;const c=AC.createDynamicsCompressor(),hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=30;c.threshold.value=-12;c.ratio.value=4;c.connect(hp).connect(MG);BUS=c;
  const d=AC.createDelay(1),fb=AC.createGain(),lp=AC.createBiquadFilter(),wet=AC.createGain();d.delayTime.value=60/168*.75;fb.gain.value=.22;lp.type='lowpass';lp.frequency.value=2400;wet.gain.value=.25;
  d.connect(lp).connect(fb).connect(d);lp.connect(wet).connect(BUS);ECO=d;
  const cv=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1023.5-1;cv[i]=Math.tanh(x*14)*.9+Math.tanh(x*3)*.1}DIST=cv;
  /* "caixa de guitarra": tira o agudo áspero e realça o médio */
  const l1=AC.createBiquadFilter(),pk=AC.createBiquadFilter(),h1=AC.createBiquadFilter();l1.type='lowpass';l1.frequency.value=3400;pk.type='peaking';pk.frequency.value=1300;pk.gain.value=4;pk.Q.value=.9;h1.type='highpass';h1.frequency.value=90;
  h1.connect(pk).connect(l1).connect(BUS);CAB=h1}
function tocarGerada(){if(!rotaMus())return;pararMus();bus();const sp=60/168/4;let passo=0,prox=AC.currentTime+.08;
  const R5={E:40,C:36,D:38,G:43,A:45};
  const SEC=[['intro',4],['verso',8],['pre',4],['refrao',8],['quebra',4],['refrao',8]],LOOP=1;
  const VERSO=['E','E','C','D','E','E','C','D'],PRE=['A','A','C','D'],REF=['E','C','G','D','E','C','G','D'];
  const RIFF=[52,52,55,52,57,52,55,52,52,52,59,57,55,52,50,52];
  const SOLO=[[76,0,4],[79,4,4],[81,8,4],[79,12,4],[79,16,4],[76,20,4],[74,24,4],[72,28,4],[74,32,4],[76,36,4],[79,40,4],[83,44,4],[81,48,6],[79,54,2],[78,56,4],[74,60,4],
              [76,64,4],[79,68,4],[81,72,4],[84,76,4],[83,80,4],[79,84,4],[76,88,8],[74,96,4],[76,100,4],[79,104,8],[81,112,6],[79,118,2],[76,120,8]];
  const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)};
  const guit=(notas,t,d,v,abaf)=>{const ws=AC.createWaveShaper();ws.curve=DIST;ws.oversample='2x';const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=abaf?1100:5200;const g=AC.createGain();
    notas.forEach((n,i)=>[-7,7].forEach(dt=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=NT(n);o.detune.value=dt+i;const pre=AC.createGain();pre.gain.value=.35;o.connect(pre).connect(ws);o.start(t);o.stop(t+d+.06)}));
    env(g,t,v,.004,d);ws.connect(lp).connect(g).connect(CAB)};
  const pc=(r,t,d,v,abaf)=>guit([r+12,r+19,r+24],t,d,v,abaf);
  const solo=(n,t,d)=>{const o=AC.createOscillator(),lfo=AC.createOscillator(),lg=AC.createGain(),ws=AC.createWaveShaper(),g=AC.createGain();
    o.type='sawtooth';o.frequency.setValueAtTime(NT(n-1),t);o.frequency.exponentialRampToValueAtTime(NT(n),t+.04);lfo.frequency.value=6;lg.gain.value=NT(n)*.008;lfo.connect(lg).connect(o.frequency);ws.curve=DIST;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.015);g.gain.setValueAtTime(.07,t+d*.85);g.gain.exponentialRampToValueAtTime(.0001,t+d+.06);
    o.connect(ws).connect(g);g.connect(CAB);g.connect(ECO);o.start(t);lfo.start(t);o.stop(t+d+.08);lfo.stop(t+d+.08)};
  const baixo=(n,t,d,v)=>{const g=AC.createGain(),lp=AC.createBiquadFilter(),ws=AC.createWaveShaper();ws.curve=DIST;lp.type='lowpass';lp.frequency.value=900;
    const o=AC.createOscillator(),s2=AC.createOscillator(),pg=AC.createGain();o.type='sawtooth';o.frequency.value=NT(n);s2.type='sine';s2.frequency.value=NT(n);pg.gain.value=.12;o.connect(pg).connect(ws).connect(lp);s2.connect(lp);
    o.start(t);s2.start(t);o.stop(t+d+.05);s2.stop(t+d+.05);env(g,t,v,.005,d);lp.connect(g).connect(BUS)};
  const ruidoBate=(t,d,f,v,tipo,q)=>{const s=AC.createBufferSource();s.buffer=ruido();const fl=AC.createBiquadFilter();fl.type=tipo;fl.frequency.value=f;if(q)fl.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(g).connect(BUS);s.start(t,Math.random());s.stop(t+d+.02)};
  const bumbo=(t,v=1)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.09);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.25);o.connect(g).connect(BUS);o.start(t);o.stop(t+.27);ruidoBate(t,.015,3000,v*.25,'bandpass')};
  const caixa=(t,v=.6)=>{ruidoBate(t,.18,2200,v,'bandpass',.8);const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(170,t+.06);env(g,t,v*.6,.002,.09);o.connect(g).connect(BUS);o.start(t);o.stop(t+.11)};
  const tom=(t,f)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+.2);env(g,t,.6,.003,.25);o.connect(g).connect(BUS);o.start(t);o.stop(t+.27)};
  const prato=(t,v=.4)=>ruidoBate(t,1.3,6000,v,'highpass');const chimbal=(t,v)=>ruidoBate(t,.035,8500,v,'highpass');const condu=(t)=>ruidoBate(t,.25,5200,.09,'bandpass',.6);
  const virada=(t,p)=>{if(p>=8){if(p%2===0)tom(t,[200,200,150,150,110,110,90,90][p-8]||90);else caixa(t,.35)}};
  const total=SEC.reduce((a,x)=>a+x[1],0)*16,loopIni=SEC.slice(0,LOOP).reduce((a,x)=>a+x[1],0)*16;
  function onde(st){let b=Math.floor(st/16);for(const [nome,n] of SEC){if(b<n)return{nome,bar:b,n};b-=n}}
  function agenda(){while(prox<AC.currentTime+.25){let st=passo;if(st>=total)st=loopIni+(st-total)%(total-loopIni);
      const p=st%16,{nome,bar,n}=onde(st),t=prox,ult=bar===n-1;
      if(nome==='intro'){guit([RIFF[p]],t,sp*.9,.09,p%4!==0);if(bar>=2){if(p%4===0)bumbo(t,.7);chimbal(t,p%2?.04:.08)}if(ult)virada(t,p)}
      if(nome==='verso'){const r=R5[VERSO[bar]];if(p%2===0)pc(r,t,sp*1.6,p%8===0?.1:.075,p%8!==0);if(p===0||p===8)baixo(r,t,sp*1.8,.5);else if(p%2===0)baixo(r,t,sp*1.6,.42);
        if(p===0||p===8||p===10)bumbo(t);if(p===4||p===12)caixa(t);if(p%2===0)chimbal(t,p%4?.05:.1);if(ult)virada(t,p)}
      if(nome==='pre'){const r=R5[PRE[bar]];if(p===0||p===8)pc(r,t,sp*7.5,.1,false);if(p%2===0)baixo(r,t,sp*1.6,.45);if(p%4===0)bumbo(t);if(bar>=2?p%2===0:(p===4||p===12))caixa(t,.3+bar*.08+(bar===3?p*.015:0));if(p===0)prato(t,.25)}
      if(nome==='refrao'){const r=R5[REF[bar]];if(p===0&&(bar===0||bar===4))prato(t,.5);if(p%2===0)pc(r,t,sp*1.8,.1,false);if(p%2===0)baixo(r,t,sp*1.7,.5);
        if(p===0||p===6||p===8||p===10)bumbo(t);if(p===4||p===12)caixa(t,.7);if(p%4===0)condu(t);
        const pos=bar*16+p;for(const [nn,s0,d] of SOLO)if(s0===pos)solo(nn,t,sp*d);if(ult)virada(t,p)}
      if(nome==='quebra'){const r=R5.E;const chug=[0,3,6,8,11,14];if(chug.includes(p))pc(r,t,sp*1.2,.11,true);if(chug.includes(p))baixo(r,t,sp*1.2,.5);
        if(p===0||p===3||p===6||p===11)bumbo(t);if(p===8)caixa(t,.8);if(p===0)prato(t,.3);if(ult&&p>=12)caixa(t,.4+(p-12)*.1)}
      passo++;prox+=sp}}
  agenda();gerada={t:setInterval(agenda,40)};setFx('Tocando: Ladeira abaixo (trilha do jogo)')}
let tocando=false;
{const cd=document.getElementById('cd');if(cd){const g=cd.getContext('2d'),S=cd.width,C=S/2,R=C-6,HOLE=R*.13,LAB=R*.34,ST=6;let ang=0,env=0,t0=performance.now(),nb=0;
  function frame(t){const dt=Math.min(50,t-t0);t0=t;const bpm=92,beat=60000/bpm;
    let lv=0;if(AN&&(gerada||(elA&&!elA.paused))){AN.getByteFrequencyData(FD);let b=0;for(let i=1;i<10;i++)b+=FD[i];lv=b/9/255}
    if(ytTocando&&lv<.05){const bt=60000/78,ph=(t%bt)/bt;lv=ph<.12?.85*(1-ph/.12):0}
    tocando=lv>.05||ytTocando;if(tocando){if(lv>env)env=lv;ang+=dt*(.0006+lv*.0012)}else ang+=dt*.00015;
    env*=Math.pow(.88,dt/16.7);const sc=1+env*.05;g.clearRect(0,0,S,S);
    for(let r=HOLE+3;r<=R;r+=ST){const n=Math.max(8,Math.floor(2*Math.PI*r/ST));
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=C+Math.cos(a+ang)*r*sc,y=C+Math.sin(a+ang)*r*sc;let v;
      if(r<LAB){v=.3+.1*Math.cos(a*2);g.fillStyle='#f1ece4'}
      else{const sheen=Math.pow(Math.max(0,Math.cos(a*2-.6)),3),groove=.5+.5*Math.sin(r*.35),wave=tocando?Math.max(0,Math.sin(r*.09-t*.006))*env:0;
        v=.24+.5*sheen+.1*groove+.45*wave;g.fillStyle=sheen>.55||wave>.5?'#ff7a5c':'#e1251b'}
      if(r>R-ST||(r>=LAB-ST&&r<LAB)){v=.85;g.fillStyle='#f1ece4'}
      const rad=Math.min(ST*.6,ST*.5*v*sc*1.15);if(rad<.4)continue;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}}
    requestAnimationFrame(frame)}requestAnimationFrame(frame)}}
/* Céu Azul (Charlie Brown Jr.) pelo player oficial do YouTube, visível no tamanho mínimo, em loop */
const MUS=['0dLX40UMUKo','r3ijnlHHxbA','4P5Qvpni4NU','DzhwydXmtH4'];let yt=null,ytOk=false,ytTocando=false,mi=0,musOn=true;try{musOn=localStorage.getItem('snr-mus')!=='0'}catch(e){}
function ytMusica(){if(!musOn)return;if(yt){if(ytOk)try{yt.playVideo()}catch(e){}return}yt='carregando';
  window.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('yt',{width:'200',height:'200',videoId:MUS[mi],playerVars:{autoplay:1,playsinline:1,rel:0},events:{
    onReady:e=>{ytOk=true;e.target.setVolume(50);if(mute)e.target.mute();if(musOn)e.target.playVideo()},
    onStateChange:e=>{ytTocando=e.data===1;if(e.data===1)setFx('Tocando: Céu Azul · Charlie Brown Jr.');if(e.data===0){e.target.seekTo(0,true);e.target.playVideo()}},
    onError:e=>{if(++mi<MUS.length)e.target.loadVideoById(MUS[mi])}}})};
  const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc)}
const bMus=document.getElementById('bMus');const musTxt=()=>{if(bMus)bMus.textContent='Música: '+(musOn?'ligada':'desligada')};musTxt();
if(bMus)bMus.addEventListener('click',()=>{musOn=!musOn;musIni=true;try{localStorage.setItem('snr-mus',musOn?'1':'0')}catch(e){}musTxt();if(musOn)ytMusica();else{if(ytOk)try{yt.pauseVideo()}catch(e){}setFx('Música parada')}});
let musAuto=true,musIni=false;try{musAuto=localStorage.getItem('snr-trilha')!=='0'}catch(e){}
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});if(!musIni&&musOn){musIni=true;ytMusica()}}
function snd(t){if(mute||!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime,P={jump:['square',300,620,.09,.045],land:['triangle',140,70,.06,.06],hit:['sawtooth',240,45,.38,.07],blip:['square',880,1320,.07,.03]}[t];
  o.type=P[0];o.frequency.setValueAtTime(P[1],n);o.frequency.exponentialRampToValueAtTime(P[2],n+P[3]);g.gain.setValueAtTime(P[4],n);g.gain.exponentialRampToValueAtTime(.0001,n+P[3]);o.connect(g);g.connect(AC.destination);o.start(n);o.stop(n+P[3]+.02)}catch(e){}}

/* ---------- recordes ---------- */
function recs(){try{const r=JSON.parse(localStorage.getItem('snr-recordes')||'[]');return Array.isArray(r)?r:[]}catch(e){return[]}}
let lastNome='';try{lastNome=localStorage.getItem('snr-nome')||''}catch(e){}
const limpaNome=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g,'').slice(0,4);
const entraNoTop=m=>{const r=recs();return m>0&&(r.length<5||m>(+r[r.length-1].m||0))};
function saveRec(m,n){const r=recs();r.push({n:limpaNome(n)||'????',m,d:new Date().toLocaleDateString('pt-BR')});r.sort((a,b)=>b.m-a.m);const t=r.slice(0,5);try{localStorage.setItem('snr-recordes',JSON.stringify(t))}catch(e){}return t}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad5=n=>String(Math.floor(n)).padStart(5,'0');
function listHTML(r,small){if(!r.length)return small?'<li><span>Nenhum rolê ainda.</span></li>':'<li class="vazio">Nenhum rolê ainda. Bora andar?</li>';
  return r.map((v,i)=>small?`<li><span>${i+1}. <b>${esc(v.n||'----')}</b></span><span>${esc(v.m)} m</span></li>`:`<li><span>${i+1}º</span><span><b>${esc(v.n||'----')}</b> ${esc(v.m)} m</span><em>${esc(v.d)}</em></li>`).join('')}
function paintRecs(){const r=recs();best=r.length?+r[0].m||0:0;document.getElementById('lst').innerHTML=listHTML(r,false);document.getElementById('hR').textContent=pad5(best)}
paintRecs();

/* ---------- telas ---------- */
const ov=document.getElementById('ov'),hD=document.getElementById('hD'),bP=document.getElementById('bPausa');
function screen(s,opt){prev=st==='rec'?prev:st;st=s;bP.textContent=s==='paused'?'Continuar':'Pausar';
  if(s==='playing'){ov.hidden=true;return}ov.hidden=false;
  if(s==='menu')ov.innerHTML='<div><p class="k">São Paulo, fim de tarde</p><h2>Partiu sessão?</h2><p>Pule cones, tambores, sacos de lixo, caixotes e cavaletes. Abaixe quando os pombos vierem. Quanto mais longe, mais rápido.</p><div class="bt"><button class="btn" data-a="play">Andar →</button><button class="btn sec" data-a="rec">Recordes</button></div></div>';
  if(s==='paused')ov.innerHTML='<div><h2>Pausado</h2><p>Respira e volta pro rolê.</p><div class="bt"><button class="btn" data-a="resume">Continuar →</button><button class="btn sec" data-a="play">Recomeçar</button></div></div>';
  if(s==='nome'){const m=Math.floor(dist/MPX),nb=m>best;
    ov.innerHTML=`<div><p class="k">${nb?'Novo recorde!':'Você entrou no top 5'}</p><h2>${m} m</h2><p>Deixe sua marca no ranking: até 4 letras.</p><form class="nome" id="fNome" autocomplete="off"><input id="iNome" maxlength="4" autocapitalize="characters" spellcheck="false" aria-label="Suas 4 letras" placeholder="AAAA" value="${esc(lastNome)}"><button class="btn" type="submit">Salvar →</button></form></div>`;
    const fi=document.getElementById('iNome');fi.addEventListener('input',()=>{fi.value=limpaNome(fi.value)});setTimeout(()=>{try{fi.focus({preventScroll:true});fi.select()}catch(_){}},60);
    document.getElementById('fNome').addEventListener('submit',e=>{e.preventDefault();const n=limpaNome(fi.value);if(!n){fi.focus();return}lastNome=n;try{localStorage.setItem('snr-nome',n)}catch(_){}saveRec(m,n);paintRecs();screen('over',{salvo:true,nb})});return}
  if(s==='over'){const m=Math.floor(dist/MPX),nb=opt&&opt.salvo?opt.nb:m>best;if(!(opt&&opt.salvo))paintRecs();
    ov.innerHTML=`<div><p class="k">Tomou um tombo</p><h2>${m} m</h2><p>${nb?'Novo recorde, '+esc(lastNome)+'! Esse foi o melhor rolê.':'O recorde é '+best+' m. Dá pra ir mais longe.'}</p><div class="bt"><button class="btn" data-a="play">De novo →</button><button class="btn sec" data-a="rec">Recordes</button></div></div>`}
  if(s==='rec')ov.innerHTML=`<div><h2>Recordes</h2><ol>${listHTML(recs(),true)}</ol><div class="bt"><button class="btn sec" data-a="back">Voltar</button></div></div>`;
  const f=ov.querySelector('.btn');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})}
ov.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;au();const v=a.dataset.a;
  if(v==='play'){reset();screen('playing')}else if(v==='resume')screen('playing');else if(v==='rec')screen('rec');else if(v==='back')screen(prev==='rec'?'menu':prev)});
screen('menu');

/* ---------- controles ---------- */
const pJ=document.getElementById('pJ'),pD=document.getElementById('pD');
function jumpDown(){au();if(st==='menu'||st==='over'){reset();screen('playing');return}if(st!=='playing')return;holdJ=true;if(ground&&!duck){ground=false;vy=-5.7;holdT=0;flipA=0;snd('jump')}}
const jumpUp=()=>{holdJ=false};
function pause(){if(st==='playing')screen('paused');else if(st==='paused')screen('playing')}
function toggleMute(){mute=!mute;if(mute)tremSomFim();if(MG)MG.gain.value=mute?0:.9;if(ytOk)try{mute?yt.mute():yt.unMute()}catch(e){}try{localStorage.setItem('snr-mute',mute?'1':'0')}catch(e){}somTxt()}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;const k=e.key;
  if(k===' '||k==='ArrowUp'||k==='w'||k==='W'){if(e.target.tagName==='BUTTON'&&k===' '&&st!=='playing')return;e.preventDefault();if(!e.repeat)jumpDown();pJ.classList.add('on')}
  else if(k==='ArrowDown'||k==='s'||k==='S'){e.preventDefault();duck=true;pD.classList.add('on')}
  else if(k==='p'||k==='P'||k==='Escape')pause();else if(k==='m'||k==='M')toggleMute()});
addEventListener('keyup',e=>{const k=e.key;if(k===' '||k==='ArrowUp'||k==='w'||k==='W'){jumpUp();pJ.classList.remove('on')}if(k==='ArrowDown'||k==='s'||k==='S'){duck=false;pD.classList.remove('on')}});
const hold=(el,dn,up)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}el.classList.add('on');dn()});['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,()=>{el.classList.remove('on');up()}))};
hold(pJ,jumpDown,jumpUp);hold(pD,()=>{duck=true},()=>{duck=false});
cv.addEventListener('pointerdown',e=>{e.preventDefault();jumpDown()});cv.addEventListener('pointerup',jumpUp);
bP.addEventListener('click',()=>{if(st==='menu'||st==='over'||st==='rec')return;pause()});
bSom.addEventListener('click',()=>{au();toggleMute()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st==='playing')screen('paused')});

/* ---------- jogo ---------- */
function spawn(){const m=dist/MPX;const t=(m>250&&Math.random()<.24)?'pombo':['cone','tambor','sacos','cavalete','caixote'][Math.random()*5|0];const f=OBF[t];
  const o={t,x:W+10,w:f[2],h:f[3],y:t==='pombo'?GY-77:GY-f[3],ph:Math.random()*112};ob.push(o);
  if(t!=='pombo'&&m>450&&Math.random()<.25){const c=OBF.cone;ob.push({t:'cone',x:W+18+o.w,w:c[2],h:c[3],y:GY-c[3]})}
  next=R(200,330)+spd*36}
function box(){if(ground&&duck)return{x:PX-18,y:GY-58,w:36,h:58};if(!ground)return{x:PX-16,y:GY+py-67,w:32,h:67};return{x:PX-15,y:GY-76,w:30,h:76}}
function die(){st='dead';shake=5;snd('hit');dead={x:PX,y:GY+py,vx:1.8,vy:-3.4,a:0,bx:PX,by:GY-8+py,bvx:4,bvy:-2.4,ba:0};
  for(let i=0;i<16;i++)parts.push({x:PX+R(-6,12),y:GY-2,vx:R(-1,3),vy:R(-2.6,-.6),l:R(18,36),r:R(.5,1.2),c:i%2?'200,186,170':'120,110,104'});puff(PX+6,14,1.4)}
/* poeira macia: nuvenzinhas que crescem, sobem um pouco e somem, levadas pelo vento */
function puff(cx,n,k){for(let i=0;i<n;i++){const l=R(28,48)*k;puffs.push({x:cx+R(-14,14),y:GY-R(1,4),vx:R(-1.4,.2)-spd*.12,vy:R(-.5,-.1),r:R(2.5,5)*k,g:R(.1,.2),l,l0:l})}}
function dust(){puff(PX,8,1)}
/* trem passando atrás do muro a cada 30 s, no mesmo sentido do skatista e mais rápido que ele (ultrapassa) */
const VT=2.6;let trem=null,tremT=1500,tremD=1,lastScroll=0;const TL=4*153;
/* som do trem: ronco grave + chiado do trilho, batidas ta-tá das rodas nas juntas e buzina na chegada */
let TS=null,NB=null;
function ruido(){if(NB)return NB;const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3.2+w*.08}return NB=b}
function tremSomIni(){if(mute||!AC)return;try{const t=AC.currentTime,src=AC.createBufferSource();src.buffer=ruido();src.loop=true;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2400;bp.Q.value=.7;
  const g1=AC.createGain(),g2=AC.createGain(),gm=AC.createGain(),pan=AC.createStereoPanner?AC.createStereoPanner():null;g1.gain.value=1;g2.gain.value=.05;gm.gain.value=0;
  src.connect(lp).connect(g1).connect(gm);src.connect(bp).connect(g2).connect(gm);if(pan){gm.connect(pan).connect(AC.destination)}else gm.connect(AC.destination);src.start(t);
  TS={src,gm,pan};
  [[330,0],[415,0]].forEach(([f])=>{const o=AC.createOscillator(),og=AC.createGain(),of=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;of.type='lowpass';of.frequency.value=1100;
    og.gain.setValueAtTime(0,t+.1);og.gain.linearRampToValueAtTime(.035,t+.18);og.gain.setValueAtTime(.035,t+.75);og.gain.linearRampToValueAtTime(0,t+.95);
    o.connect(of).connect(og).connect(pan||AC.destination);o.start(t+.1);o.stop(t+1)})}catch(e){TS=null}}
function tremSomFim(){if(!TS)return;try{const t=AC.currentTime;TS.gm.gain.cancelScheduledValues(t);TS.gm.gain.setTargetAtTime(0,t,.15);TS.src.stop(t+.8)}catch(e){}TS=null}
function clack(p){if(mute||!AC||!TS)return;try{const t=AC.currentTime;[0,.075].forEach(dt=>{const s=AC.createBufferSource();s.buffer=ruido();const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=950;f.Q.value=2.5;
  const g=AC.createGain();g.gain.setValueAtTime(.0001,t+dt);g.gain.exponentialRampToValueAtTime(.32*p,t+dt+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dt+.06);s.connect(f).connect(g).connect(TS.pan||AC.destination);s.start(t+dt,Math.random());s.stop(t+dt+.08)})}catch(e){}}
const TRUQ=[];for(let c=0;c<4;c++){TRUQ.push(c*153+22,c*153+128)}
function moveTrem(k){const ds=scroll-lastScroll;lastScroll=scroll;tremT+=k;
  if(!trem&&tremT>=1800){tremT=0;trem={d:1,x:-TL-10};tremSomIni()}
  if(trem){const x0=trem.x;trem.x+=VT*k;
    const vis=Math.max(0,Math.min(trem.x+TL,W)-Math.max(trem.x,0))/W,near=Math.min(1,vis*1.6+(Math.max(0,1-Math.min(Math.abs(trem.x+TL-0),Math.abs(trem.x-W))/160))*.25);
    if(TS){try{TS.gm.gain.setTargetAtTime(mute?0:.2*near,AC.currentTime,.08);if(TS.pan)TS.pan.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,((trem.x+TL/2)-W/2)/W)),AC.currentTime,.1)}catch(e){}}
    for(const q of TRUQ){const a=x0+(trem.d<0?TL-q:q),b=trem.x+(trem.d<0?TL-q:q);if((a-W/2)*(b-W/2)<=0&&a!==b)clack(.6+.4*vis)}
    if(trem.x>W+20||trem.x<-TL-20){trem=null;tremSomFim()}}}
function update(k){fr+=k;moveTrem(k);
  if(st==='menu'){scroll+=1.6*k;return}
  if(st==='playing'){spd=Math.min(9,spd+.001*k);const dx=spd*k;dist+=dx;scroll+=dx;
    if(!ground){const g=duck?.7:(holdJ&&holdT<14)?.1:.26;if(holdJ)holdT+=k;vy+=g*k;py+=vy*k;flipA+=k/40;if(py>=0){py=0;vy=0;ground=true;flipA=0;dust();snd('land')}}
    next-=dx;if(next<=0)spawn();
    for(const o of ob)o.x-=dx*(o.t==='pombo'?1.3:1);ob=ob.filter(o=>o.x>-60);
    const b=box();for(const o of ob){if(b.x<o.x+o.w-2&&b.x+b.w>o.x+2&&b.y<o.y+o.h-2&&b.y+b.h>o.y+2){die();break}}
    const m=Math.floor(dist/MPX);if(m>=lastM+100){lastM=m-m%100;snd('blip')}hD.textContent=pad5(m)}
  if(dead){deadT+=k;spd*=Math.pow(.94,k);scroll+=spd*k;for(const o of ob)o.x-=spd*k;const d=dead;
    d.vy+=.22*k;d.x+=d.vx*k;d.y+=d.vy*k;if(d.y<GY)d.a+=.17*k;if(d.y>=GY){d.y=GY;d.vy=0;d.vx*=.85}
    const bf=GY-5;d.bvy+=.28*k;d.bx+=d.bvx*k;d.by+=d.bvy*k;if(d.by<bf)d.ba+=.32*k;if(d.by>bf){d.by=bf;d.bvy*=-.35;d.bvx*=.9;d.ba*=.6}
    if(st==='dead'&&deadT>55)screen(entraNoTop(Math.floor(dist/MPX))?'nome':'over')}
  for(const p of parts){p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.07*k;p.l-=k}parts=parts.filter(p=>p.l>0);
  const wind=nz(fr*.004,50),vel=st==='playing'||dead?spd:1.6;
  for(const p of puffs){p.x+=(p.vx+wind*.25)*k;p.y+=p.vy*k;p.vy*=.97;p.r+=p.g*k;p.l-=k}puffs=puffs.filter(p=>p.l>0);
  /* remada: o pé de trás toca o chão e levanta um pouco de poeira */
  if(st==='playing'&&ground&&!duck){const cyc=fr%170;if(cyc<96&&Math.floor(cyc%48)===27&&Math.floor((cyc-k)%48)!==27){puffs.push({x:PX-16,y:GY-1,vx:-spd*.18,vy:-.15,r:2.5,g:.12,l:26,l0:26})}}
  /* folhas soltas das árvores, rodopiando com o vento */
  if(Math.random()<.018*k)leaves.push({x:R(W*.3,W+20),y:R(30,110),vx:0,vy:0,a:R(0,6),va:R(-.15,.15),s:R(.8,1.4),c:['#6f8a2e','#8a9a34','#b08a32','#7a6a2a'][Math.random()*4|0],ph:R(0,99)});
  for(const f of leaves){f.vx=-vel*.45+wind*.9-.15+nz(fr*.02,f.ph)*.4;f.vy=.32+nz(f.ph,fr*.02)*.35;f.x+=f.vx*k;f.y+=f.vy*k;f.a+=f.va*k;
    if(f.y>GY-1+R(0,8)){f.y=GY-1;f.vy=0;f.va=0;f.vx=-vel}}leaves=leaves.filter(f=>f.x>-10&&f.y<H);
  for(const m of motes){m.x+=(-vel*.08+wind*.2+nz(m.p,fr*.01)*.15)*k;m.y+=nz(fr*.01,m.p)*.12*k;if(m.x<-4)m.x+=W+8;if(m.x>W+4)m.x-=W+8}}
/* pombo: 3 batidas de asa (8 quadros, ~2,5 por segundo) e depois um planeio, com o corpo subindo na batida */
function drawOb(o){if(o.t==='pombo'){const t=(fr+o.ph)%112,fl=t<72,u=(t%24)/24,q=fl?Math.floor(u*8):8,bob=fl?-Math.sin(u*Math.PI*2)*.9:(t-72)*.03-.6;
    x.drawImage(IMG.pombos,q*120,0,120,96,o.x-9,o.y-12+bob,40,32);return}
  const f=OBF[o.t];shadow(o.x+o.w/2+2,o.w+14,.55);x.drawImage(IMG.obstaculos,f[0]*180,0,180,120,o.x-f[1],GY-40,60,40)}
function skater(){
  if(dead){const d=dead;shadow(d.x,44,.35);x.save();x.translate(d.bx,d.by);x.rotate(d.ba);spr('shape',-70,-100);x.restore();
    x.save();x.translate(d.x,d.y-40);x.rotate(d.a);spr('fall',-70,-65);x.restore();return}
  const y0=GY+py,hgt=-py;shadow(PX,Math.max(22,60-hgt*.35),Math.max(.14,.55-hgt*.005));
  let n;if(!ground)n=(flipA>.2&&flipA<.5)?'flip1':'air';else if(duck)n='duck';else{const cyc=fr%170;n=((st==='playing'||st==='menu')&&cyc<96)?'push'+Math.floor((cyc%48)/6):(Math.floor(fr/14)%2?'ride1':'ride0')}
  spr(n,PX-70,y0-105)}
/* granulação de filme: 3 texturas de ruído sorteadas a cada quadro */
const GR=[];for(let g=0;g<3;g++){const c=document.createElement('canvas');c.width=c.height=160;const q=c.getContext('2d'),d=q.createImageData(160,160);
  for(let i=0;i<d.data.length;i+=4){const v=128+(Math.random()-.5)*110;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}q.putImageData(d,0,0);GR.push(c)}
const SUN={x:330,y:150};
function drawTrem(){if(!trem)return;const T=IMG.trem;x.save();x.translate(trem.x+(trem.d<0?TL:0),0);if(trem.d<0)x.scale(-1,1);
  x.save();x.translate(150,0);x.scale(-1,1);x.drawImage(T,300,0,300,68,0,113,150,34);x.restore();
  x.drawImage(T,0,0,300,68,153,113,150,34);x.drawImage(T,0,0,300,68,306,113,150,34);x.drawImage(T,300,0,300,68,459,113,150,34);x.restore()}
function draw(){x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.fillStyle='#1a1418';x.fillRect(0,0,cv.width,cv.height);
  if(!ready()){x.setTransform(K,0,0,K,0,0);x.fillStyle='#9b8d84';x.font='16px Anton, Impact, sans-serif';x.textAlign='center';x.fillText('CARREGANDO…',W/2,H/2);return}
  /* câmera na mão: balanço suave (ruído) que cresce com a velocidade, mais o tranco do tombo */
  const vel=st==='playing'||dead?spd:1.6,amp=.35+vel*.11;
  let cx=nz(fr*.007,11)*amp,cy=nz(33,fr*.007)*amp*.6;
  if(shake>.2){cx+=R(-1,1)*shake;cy+=R(-1,1)*shake;shake*=.86}
  x.setTransform(1,0,0,1,0,0);x.drawImage(IMG.ceu,0,0,cv.width,Math.round(170*K));
  const L=(n,f,y,e,par)=>{x.setTransform(1,0,0,1,cx*par*K,cy*par*K);layer(n,f,y,e)};
  L('nuvens',.03,0,fr*.05+nz(fr*.001,7)*30,.05);L('longe',.07,26,0,.1);
  /* névoa quente entre os planos (perspectiva aérea) */
  x.setTransform(K,0,0,K,0,0);let hz=x.createLinearGradient(0,90,0,170);hz.addColorStop(0,'rgba(255,170,130,0)');hz.addColorStop(1,'rgba(255,170,130,.10)');x.fillStyle=hz;x.fillRect(0,90,W,80);
  L('meio',.17,66,0,.2);
  x.setTransform(K,0,0,K,0,0);hz=x.createLinearGradient(0,100,0,170);hz.addColorStop(0,'rgba(240,150,120,0)');hz.addColorStop(1,'rgba(240,150,120,.07)');x.fillStyle=hz;x.fillRect(0,100,W,70);
  L('casas',.45,10,0,.5);
  x.setTransform(K,0,0,K,cx*.5*K,cy*.5*K);drawTrem();
  /* raios de sol atravessando a favela, mexendo devagar */
  x.setTransform(K,0,0,K,0,0);x.globalCompositeOperation='lighter';
  for(let i=0;i<7;i++){const a=-2.5+i*.36+nz(i*9,fr*.002)*.06,len=340,w=.07+(i%3)*.03,al=.012+.01*(nz(fr*.003,i*5)+1);
    const g=x.createLinearGradient(SUN.x,SUN.y,SUN.x+Math.cos(a)*len,SUN.y+Math.sin(a)*len);g.addColorStop(0,'rgba(255,190,130,'+al.toFixed(3)+')');g.addColorStop(1,'rgba(255,190,130,0)');x.fillStyle=g;
    x.beginPath();x.moveTo(SUN.x,SUN.y);x.lineTo(SUN.x+Math.cos(a-w)*len,SUN.y+Math.sin(a-w)*len);x.lineTo(SUN.x+Math.cos(a+w)*len,SUN.y+Math.sin(a+w)*len);x.fill()}
  x.globalCompositeOperation='source-over';
  L('muro',1,130,0,1);
  /* desfoque de movimento no asfalto quando a velocidade sobe */
  if(vel>4.2){x.save();x.setTransform(1,0,0,1,0,0);x.beginPath();x.rect(0,Math.round(205*K),cv.width,cv.height);x.clip();
    const a=Math.min(.32,(vel-4.2)*.09);x.globalAlpha=a;L('muro',1,130,-vel*.6,1);x.globalAlpha=a*.6;L('muro',1,130,-vel*1.3,1);x.restore()}
  x.setTransform(K,0,0,K,cx*K,cy*K);
  for(const o of ob)drawOb(o);skater();
  for(const p of puffs){const t=p.l/p.l0,al=Math.min(1,t*1.6)*(1-t*.25)*.32;const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);g.addColorStop(0,'rgba(196,176,156,'+al.toFixed(3)+')');g.addColorStop(1,'rgba(196,176,156,0)');x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}
  for(const p of parts){x.fillStyle='rgba('+p.c+','+Math.min(1,p.l/14).toFixed(2)+')';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}
  for(const f of leaves){x.save();x.translate(f.x,f.y);x.rotate(f.a);x.scale(f.s,f.s*Math.max(.25,Math.abs(Math.cos(f.a*1.7))));x.fillStyle=f.c;x.beginPath();x.ellipse(0,0,1.8,.9,0,0,7);x.fill();x.restore()}
  /* luz: brilho do sol, partículas de poeira acesas no ar, gradação de cor, vinheta e granulação */
  x.setTransform(K,0,0,K,0,0);x.globalCompositeOperation='lighter';
  let g=x.createRadialGradient(SUN.x,SUN.y,0,SUN.x,SUN.y,260);g.addColorStop(0,'rgba(255,170,100,.22)');g.addColorStop(.35,'rgba(255,140,90,.07)');g.addColorStop(1,'rgba(255,140,90,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(const m of motes){const d=Math.hypot(m.x-SUN.x,m.y-SUN.y),al=Math.max(0,1-d/260)*(.35+.35*Math.sin(fr*.05+m.p));if(al<.02)continue;x.fillStyle='rgba(255,214,170,'+al.toFixed(3)+')';x.beginPath();x.arc(m.x,m.y,m.s*.6,0,7);x.fill()}
  x.globalCompositeOperation='soft-light';g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(60,40,110,.35)');g.addColorStop(1,'rgba(255,150,80,.35)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.globalCompositeOperation='source-over';
  const v=x.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(20,10,30,.18)');v.addColorStop(.55,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=v;x.fillRect(0,0,W,H);
  g=x.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(8,4,12,.45)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='overlay';x.globalAlpha=.10;
  const gc=GR[(fr|0)%3];x.fillStyle=x.createPattern(gc,'repeat');x.translate(-(Math.random()*160|0),-(Math.random()*160|0));x.fillRect(0,0,cv.width+160,cv.height+160);
  x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
let last=performance.now();
function loop(t){const dt=Math.min(50,t-last);last=t;if(st!=='paused'&&st!=='rec')update(dt/16.667);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}
