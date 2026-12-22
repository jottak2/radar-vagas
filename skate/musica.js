/* Trilha do rolê: Céu Azul (Charlie Brown Jr.) pelo player oficial do YouTube, visível, em loop,
   e o CD em meio-tom girando e pulsando no ritmo. Começa quando a pessoa entra no jogo. */
{
const MUS=['0dLX40UMUKo','r3ijnlHHxbA','4P5Qvpni4NU','DzhwydXmtH4'];let yt=null,ytOk=false,ytTocando=false,mi=0,musOn=true,ini=false;
try{musOn=localStorage.getItem('snr-mus')!=='0'}catch(e){}
const fx=document.getElementById('faixa');const setFx=t=>{if(fx)fx.textContent=t};
function ytMusica(){if(!musOn)return;if(yt){if(ytOk)try{yt.playVideo()}catch(e){}return}yt='carregando';
  window.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('yt',{width:'200',height:'200',videoId:MUS[mi],playerVars:{autoplay:1,playsinline:1,rel:0},events:{
    onReady:e=>{ytOk=true;e.target.setVolume(45);if(musOn)e.target.playVideo()},
    onStateChange:e=>{ytTocando=e.data===1;if(e.data===1)setFx('Tocando: Céu Azul · Charlie Brown Jr.');if(e.data===0){e.target.seekTo(0,true);e.target.playVideo()}},
    onError:e=>{if(++mi<MUS.length)e.target.loadVideoById(MUS[mi])}}})};
  const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc)}
const bMus=document.getElementById('bMus');const musTxt=()=>{if(bMus)bMus.textContent='Música: '+(musOn?'ligada':'desligada')};musTxt();
if(bMus)bMus.addEventListener('click',()=>{musOn=!musOn;ini=true;try{localStorage.setItem('snr-mus',musOn?'1':'0')}catch(e){}musTxt();if(musOn)ytMusica();else{if(ytOk)try{yt.pauseVideo()}catch(e){}setFx('Música parada')}});
/* o jogo roda num iframe: quando a pessoa clica nele, a janela perde o foco para o iframe */
const ehJogo=()=>document.activeElement&&document.activeElement.id==='jogo';
function entrou(){if(!ini&&musOn){ini=true;ytMusica()}}
addEventListener('blur',()=>setTimeout(()=>{if(ehJogo())entrou()},0));
document.addEventListener('pointerdown',e=>{if(e.target.closest('.game'))entrou()});
/* CD em meio-tom */
const cd=document.getElementById('cd');if(cd){const g=cd.getContext('2d'),S=cd.width,C=S/2,R=C-6,HOLE=R*.13,LAB=R*.34,ST=6;let ang=0,env=0,t0=performance.now();
  function frame(t){const dt=Math.min(50,t-t0);t0=t;let lv=0;
    if(ytTocando){const bt=60000/78,ph=(t%bt)/bt;lv=ph<.12?.85*(1-ph/.12):0}
    if(ytTocando){if(lv>env)env=lv;ang+=dt*(.0006+lv*.0012)}else ang+=dt*.00015;
    env*=Math.pow(.88,dt/16.7);const sc=1+env*.05;g.clearRect(0,0,S,S);
    for(let r=HOLE+3;r<=R;r+=ST){const n=Math.max(8,Math.floor(2*Math.PI*r/ST));
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=C+Math.cos(a+ang)*r*sc,y=C+Math.sin(a+ang)*r*sc;let v;
      if(r<LAB){v=.3+.1*Math.cos(a*2);g.fillStyle='#f1ece4'}
      else{const sheen=Math.pow(Math.max(0,Math.cos(a*2-.6)),3),groove=.5+.5*Math.sin(r*.35),wave=ytTocando?Math.max(0,Math.sin(r*.09-t*.006))*env:0;
        v=.24+.5*sheen+.1*groove+.45*wave;g.fillStyle=sheen>.55||wave>.5?'#ff7a5c':'#e1251b'}
      if(r>R-ST||(r>=LAB-ST&&r<LAB)){v=.85;g.fillStyle='#f1ece4'}
      const rad=Math.min(ST*.6,ST*.5*v*sc*1.15);if(rad<.4)continue;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}}
    requestAnimationFrame(frame)}requestAnimationFrame(frame)}
}
