/* Trilha do rolê: Céu Azul (Charlie Brown Jr.) pelo player oficial do Spotify (iFrame API), em loop,
   dentro do cartão vermelho com barra de tempo e botão de tocar/pausar. Começa quando a pessoa entra no jogo.
   Quem está logado no Spotify no navegador ouve a faixa inteira; sem login, o Spotify toca uma prévia. */
{
const URI='spotify:track:3cqeso9qMA6HoISorEoFfk';
let ctl=null,pronto=false,tocando=false,musOn=true,ini=false,quer=false,dur=0,pos=0;
try{musOn=localStorage.getItem('snr-mus')!=='0'}catch(e){}
const $=id=>document.getElementById(id),fx=$('faixa');const setFx=t=>{if(fx)fx.textContent=t};
const PLAY='M5 3l12 7-12 7z',PAUSE='M5 3h3.5v14H5zM11.5 3H15v14h-3.5z';
const ico=()=>$('ppIco').firstElementChild.setAttribute('d',tocando?PAUSE:PLAY);
const mm=ms=>{const s=Math.max(0,Math.floor(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
window.onSpotifyIframeApiReady=API=>{
  API.createController($('sp'),{uri:URI,width:'100%',height:80,theme:'dark'},c=>{ctl=c;
    c.addListener('ready',()=>{pronto=true;if(quer)c.play()});
    c.addListener('playback_update',e=>{const d=e.data;tocando=!d.isPaused;dur=d.duration||0;pos=d.position||0;ico();
      $('pBar').style.width=(dur?pos/dur*100:0)+'%';$('pTempo').textContent='-'+mm(dur-pos);
      if(!d.isPaused)setFx('Tocando agora no Spotify');
      if(dur&&pos>=dur-400&&musOn){c.seek(0);c.resume()}});   /* acabou: volta pro começo */
  })};
const sc=document.createElement('script');sc.src='https://open.spotify.com/embed/iframe-api/v1';sc.async=true;document.head.appendChild(sc);
function tocar(){if(!musOn)return;quer=true;if(ctl&&pronto)ctl.play()}
$('bPP').addEventListener('click',()=>{ini=true;if(!ctl)return;if(!pronto){quer=true;return}tocando?ctl.pause():(pos>0?ctl.resume():ctl.play())});
$('bRec').addEventListener('click',()=>{if(ctl&&pronto){ctl.seek(0);ctl.resume()}});
const bMus=$('bMus');const musTxt=()=>{bMus.textContent=musOn?'+':'−';bMus.title=musOn?'Música ligada (clique para desligar)':'Música desligada (clique para ligar)'};musTxt();
bMus.addEventListener('click',()=>{musOn=!musOn;ini=true;try{localStorage.setItem('snr-mus',musOn?'1':'0')}catch(e){}musTxt();if(musOn)tocar();else{if(ctl&&pronto)ctl.pause();setFx('Música desligada')}});
/* o jogo roda num iframe: quando a pessoa clica nele, a música começa */
function entrou(){if(!ini&&musOn){ini=true;tocar()}}
document.addEventListener('pointerdown',e=>{if(e.target.closest('.game'))entrou()});
addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.id==='jogo')entrou()},0));
}
