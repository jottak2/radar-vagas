/* Trilha do rolê: Céu Azul (Charlie Brown Jr.) pelo player oficial do YouTube (visível, 200×200), em loop,
   dentro de um cartão de player com barra de tempo e botão de tocar/pausar. Começa quando a pessoa entra no jogo. */
{
const MUS=['0dLX40UMUKo','r3ijnlHHxbA','4P5Qvpni4NU','DzhwydXmtH4'];let yt=null,ytOk=false,tocando=false,mi=0,musOn=true,ini=false;
try{musOn=localStorage.getItem('snr-mus')!=='0'}catch(e){}
const $=id=>document.getElementById(id),fx=$('faixa');const setFx=t=>{if(fx)fx.textContent=t};
const PLAY='M5 3l12 7-12 7z',PAUSE='M5 3h3.5v14H5zM11.5 3H15v14h-3.5z';
const ico=()=>$('ppIco').firstElementChild.setAttribute('d',tocando?PAUSE:PLAY);
function ytMusica(){if(!musOn)return;if(yt){if(ytOk)try{yt.playVideo()}catch(e){}return}yt='carregando';
  window.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('yt',{width:'200',height:'200',videoId:MUS[mi],playerVars:{autoplay:1,playsinline:1,rel:0},events:{
    onReady:e=>{ytOk=true;e.target.setVolume(45);if(musOn)e.target.playVideo()},
    onStateChange:e=>{tocando=e.data===1;ico();if(e.data===1)setFx('Tocando agora');else if(e.data===2)setFx('Pausado');if(e.data===0){e.target.seekTo(0,true);e.target.playVideo()}},
    onError:e=>{if(++mi<MUS.length)e.target.loadVideoById(MUS[mi])}}})};
  const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc)}
const mm=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
setInterval(()=>{if(!ytOk)return;try{const d=yt.getDuration()||0,c=yt.getCurrentTime()||0;$('pBar').style.width=(d?c/d*100:0)+'%';$('pTempo').textContent='-'+mm(d-c)}catch(e){}},500);
$('bPP').addEventListener('click',()=>{ini=true;if(!yt){musOn=true;ytMusica();return}if(!ytOk)return;try{tocando?yt.pauseVideo():yt.playVideo()}catch(e){}});
$('bRec').addEventListener('click',()=>{if(ytOk)try{yt.seekTo(0,true);yt.playVideo()}catch(e){}});
const bMus=$('bMus');const musTxt=()=>{bMus.textContent=musOn?'+':'−';bMus.title=musOn?'Música ligada (clique para desligar)':'Música desligada (clique para ligar)'};musTxt();
bMus.addEventListener('click',()=>{musOn=!musOn;ini=true;try{localStorage.setItem('snr-mus',musOn?'1':'0')}catch(e){}musTxt();if(musOn)ytMusica();else{if(ytOk)try{yt.pauseVideo()}catch(e){}setFx('Música desligada')}});
/* o jogo roda num iframe: quando a pessoa clica nele, a música começa */
const ehJogo=()=>document.activeElement&&document.activeElement.id==='jogo';
function entrou(){if(!ini&&musOn){ini=true;ytMusica()}}
addEventListener('blur',()=>setTimeout(()=>{if(ehJogo())entrou()},0));
document.addEventListener('pointerdown',e=>{if(e.target.closest('.game'))entrou()});
}
