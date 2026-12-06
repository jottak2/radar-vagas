/* Skate na rua — jogo em pixel art (480×270), tudo desenhado em código. */
{
const cv=document.getElementById('c'),x=cv.getContext('2d');
const W=480,H=270,GY=246,PX=92,TW=960;
x.imageSmoothingEnabled=false;

/* ---------- utilidades ---------- */
let seed=20261205;const sr=()=>(seed=(seed*16807)%2147483647)/2147483647;
const SR=(a,b)=>a+sr()*(b-a),SI=(a,b)=>Math.floor(SR(a,b+1)),R=(a,b)=>a+Math.random()*(b-a);
const HX={};const hex=h=>HX[h]||(HX[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const shade=(c,k)=>{const A=hex(c);return'#'+A.map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0')).join('')};
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;if(f)f(g,w,h);return c};
function buf(w,h){const d=new Uint8ClampedArray(w*h*4);const B={w,h,d,
  set(px,py,c,a=255){px=Math.round(px);py=Math.round(py);if(py<0||py>=h)return;px=((px%w)+w)%w;const i=(py*w+px)*4,C=hex(c);d[i]=C[0];d[i+1]=C[1];d[i+2]=C[2];d[i+3]=a},
  on(px,py){px=Math.round(px);py=Math.round(py);if(py<0||py>=h)return false;px=((px%w)+w)%w;return d[(py*w+px)*4+3]>0},
  rect(px,py,ww,hh,c){for(let j=0;j<hh;j++)for(let i=0;i<ww;i++)B.set(px+i,py+j,c)},
  line(x0,y0,x1,y1,c,t=1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx-dy;for(;;){B.rect(x0,y0,t,t,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>-dy){e-=dy;x0+=sx}if(e2<dx){e+=dx;y0+=sy}}},
  canvas(){return mk(w,h,g=>g.putImageData(new ImageData(d,w,h),0,0))}};return B}
function vnoise(w,h,cell){const gw=Math.ceil(w/cell),gh=Math.ceil(h/cell)+2,g=[];for(let i=0;i<gw*gh;i++)g.push(sr());
  const v=(a,b)=>g[(((b%gh)+gh)%gh)*gw+(((a%gw)+gw)%gw)];
  return(px,py)=>{const fx=px/cell,fy=py/cell,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
    return(v(ix,iy)*(1-sx)+v(ix+1,iy)*sx)*(1-sy)+(v(ix,iy+1)*(1-sx)+v(ix+1,iy+1)*sx)*sy}}
/* contorno automático de 1px num canvas com transparência */
function outline(c,col='#1a1210'){const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),d=im.data,w=c.width,h=c.height,a=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)a[i]=d[i*4+3]>110?1:0;const C=hex(col);
  for(let y=0;y<h;y++)for(let x0=0;x0<w;x0++){const i=y*w+x0;if(a[i]){d[i*4+3]=255;continue}
    if((x0>0&&a[i-1])||(x0<w-1&&a[i+1])||(y>0&&a[i-w])||(y<h-1&&a[i+w])){d[i*4]=C[0];d[i*4+1]=C[1];d[i*4+2]=C[2];d[i*4+3]=255}else d[i*4+3]=0}
  g.putImageData(im,0,0);return c}
function fromRows(rows,pal,pad=1){const w=Math.max(...rows.map(r=>r.length))+pad*2,h=rows.length+pad*2;
  return outline(mk(w,h,g=>rows.forEach((r,y)=>[...r].forEach((ch,i)=>{if(pal[ch]){g.fillStyle=pal[ch];g.fillRect(i+pad,y+pad,1,1)}}))))}

/* ---------- céu (fixo): cores apagadas de fim de tarde ---------- */
const SKY=(()=>{const b=buf(W,170),st=['#3a3753','#423d5c','#4d4564','#5a4c6b','#6b536f','#7e5a71','#94616f','#aa6a6c','#c07669','#d4856a','#e2976d','#ecaa74'];
  for(let y=0;y<170;y++)for(let i=0;i<W;i++){const t=Math.min(1,y/160)*(st.length-1),k=Math.floor(t),f=t-k;b.set(i,y,st[Math.min(st.length-1,k+((f*16>BAY[(y%4)*4+i%4])?1:0))])}
  return b.canvas()})();
const CLOUD=(()=>{const h=130,b=buf(TW,h),m=new Uint8Array(TW*h);
  for(let n=0;n<26;n++){const cy=SR(6,118),cx=SR(0,TW),len=SR(50,160),k=SI(4,8);
    for(let j=0;j<k;j++){const ex=cx+SR(-len/2,len/2),ey=cy+SR(-4,4),rx=SR(18,len*.55),ry=SR(2.5,6.5);
      for(let y=Math.floor(ey-ry);y<=ey+ry;y++)for(let i=Math.floor(ex-rx);i<=ex+rx;i++){const dx=(i-ex)/rx,dy=(y-ey)/ry;if(dx*dx+dy*dy<1&&y>=0&&y<h)m[y*TW+(((i%TW)+TW)%TW)]=1}}}
  const M=(i,y)=>y>=0&&y<h&&m[y*TW+(((i%TW)+TW)%TW)];
  for(let y=0;y<h;y++)for(let i=0;i<TW;i++){if(!M(i,y))continue;const t=y/h,body=mix('#3f3a56','#5d4964',t),mid=mix('#4f4562','#8a5a6c',t),lit=mix('#6a5470','#d08a78',t);
    let c=body;if(!M(i,y+1))c=lit;else if(!M(i,y+2))c=BAY[(y%4)*4+i%4]<10?lit:mid;else if(!M(i,y+3))c=mid;else if(!M(i,y+4)&&BAY[(y%4)*4+i%4]<6)c=mid;b.set(i,y,c)}
  return b.canvas()})();
/* ---------- cidade ao fundo ---------- */
const FAR=(()=>{const h=104,b=buf(TW,h);let a=0;
  while(a<TW){const tall=sr()<.22,w=tall?SI(14,26):SI(10,30),bh=tall?SI(62,98):SI(22,58),top=h-bh,f=sr()<.5?'#6a6383':'#635c7c';
    b.rect(a,top,w,bh,f);b.rect(a+w-3,top,3,bh,'#57506f');b.rect(a,top,w,1,'#7a7392');
    for(let y=top+4;y<h-3;y+=4)for(let i=a+2;i<a+w-3;i+=3)if(sr()<.07)b.rect(i,y,1,2,sr()<.6?'#d9a777':'#efc690');
    if(tall&&sr()<.6){b.rect(a+Math.floor(w/2)-1,top-SI(6,14),2,14,'#57506f')}else if(sr()<.4)b.line(a+SI(2,w-3),top,a+SI(2,w-3),top-SI(3,8),'#57506f');
    a+=w+SI(-3,2)}
  return b.canvas()})();
const MID=(()=>{const h=52,b=buf(TW,h);let a=0;const hz=c=>mix(c,'#8e6a78',.42);
  while(a<TW){const w=SI(20,44),bh=SI(10,26),top=h-bh,wall=hz(['#8d6b62','#8a7b78','#946a5c','#7e7474'][SI(0,3)]);
    b.rect(a,top,w,bh,wall);b.rect(a+w-2,top,2,bh,shade(wall,.85));
    for(let y=top+4;y<h-3;y+=8)for(let i=a+3;i<a+w-5;i+=9)b.rect(i,y,4,4,sr()<.22?hz('#f0b878'):shade(wall,.62));
    if(sr()<.45){for(let r=0;r<5;r++)b.rect(a-1+r,top-5+r,w+2-r*2,1,hz(r%2?'#8a4f45':'#7a4339'))}
    else{b.rect(a,top-2,w,2,hz('#a69e96'));if(sr()<.6){const cx=a+SI(2,w-12);b.rect(cx,top-9,12,7,hz('#34507f'));b.rect(cx,top-9,12,1,hz('#5d7cb8'))}}
    a+=w+SI(0,6)}
  return b.canvas()})();
/* ---------- casas grandes logo atrás do muro ---------- */
const NEAR=(()=>{const h=124,b=buf(TW,h),bot=h,n=vnoise(TW,h,10);
  const brick=(x0,y0,w,hh,k=1)=>{for(let y=0;y<hh;y++)for(let i=0;i<w;i++){const Y=y0+y,X=x0+i,row=Math.floor(Y/4),off=row%2?5:0,mort=Y%4===3||((X+off)%10===9);
      b.set(X,Y,shade(mort?'#6a4236':['#97543f','#a15c45','#8c4c39','#a9644a','#93573f'][(Math.floor((X+off)/10)*7+row*3)%5],k*(.95+sr()*.08)))}};
  const tank=(cx,by)=>{b.rect(cx+5,by-8,18,8,'#857b74');b.rect(cx+5,by-8,18,1,'#a0968e');b.rect(cx+20,by-8,3,8,'#6a615b');
    const cols=['#1f3153','#273d66','#304a7a','#39578a','#416296','#39578a','#304a7a','#273d66','#1f3153'],ty=by-8-20;
    for(let i=0;i<28;i++){const c=cols[Math.floor(i/28*cols.length)];for(let y=3;y<20;y++)b.set(cx+i,ty+y,(y-3)%4===3?shade(c,.82):c)}
    b.rect(cx-1,ty+1,30,3,'#2a3f68');b.rect(cx,ty,28,1,'#5774ad');b.rect(cx+8,ty-2,12,2,'#22355a');b.rect(cx+9,ty-2,10,1,'#4a68a2')};
  const win=(wx,wy,pl)=>{b.rect(wx-2,wy-2,20,22,'#b9b0a5');b.rect(wx-2,wy+18,20,2,'#7c736b');b.rect(wx+16,wy-2,2,22,'#857c74');const lit=sr()<.32,grade=sr()<.35;
    for(let y=0;y<18;y++)for(let i=0;i<16;i++){let c=lit?mix('#f2bd7a','#c47c48',y/18):((i+y<10)?'#4a4352':'#2c2832');if(!lit&&i===2+y/3)c='#5a5262';b.set(wx+i,wy+y,c)}
    b.rect(wx+7,wy,2,18,'#3a3030');b.rect(wx,wy+8,16,1,'#3a3030');if(grade)for(let i=1;i<16;i+=3)b.rect(wx+i,wy,1,18,'#1d191b');
    for(let k=0;k<2;k++){const sx=wx+SI(0,15);for(let y=wy+20;y<wy+20+SI(4,14);y++)b.set(sx,y,shade(pl,.8),150)}};
  let a=0;
  while(a<TW){const w=SI(72,122),floors=SI(2,3),fh=30,top=bot-floors*fh-6,isBrick=sr()<.34,pl=['#8c8580','#968a80','#9e8f81','#857e80','#958b84'][SI(0,4)];
    if(isBrick)brick(a,top,w,bot-top);
    else{for(let y=top;y<bot;y++)for(let i=a;i<a+w;i++){const v=n(i,y);b.set(i,y,shade(pl,.86+v*.18+sr()*.05))}
      for(let p=0;p<SI(1,3);p++){const px0=a+SI(4,w-30),py0=top+SI(8,bot-top-18),pw=SI(12,26),ph=SI(8,14);brick(px0,py0,pw,ph);b.rect(px0,py0-1,pw,1,shade(pl,1.1));b.rect(px0,py0+ph,pw,1,shade(pl,.75))}}
    const base=isBrick?'#97543f':pl;b.rect(a+w-3,top,3,bot-top,shade(base,.74));b.rect(a,top,1,bot-top,shade(base,1.08));
    for(let f=1;f<floors;f++){const ly=top+6+f*fh-3;b.rect(a-1,ly,w+2,2,'#a49c94');b.rect(a-1,ly,w+2,1,'#bdb5ab');b.rect(a,ly+2,w,1,'#5f5752')}
    const nw=Math.max(1,Math.floor(w/42));for(let f=0;f<floors;f++)for(let k=0;k<nw;k++){const wx=a+Math.round((k+.5)*w/nw)-8;win(wx,top+10+f*fh,pl)}
    const tiled=sr()<.28;
    if(tiled){for(let r=0;r<10;r++){for(let i=-2;i<w+2;i++){const c=(i%6===0||r%3===2)?'#6e3a31':(r<2?'#a35b4c':'#8a4f45');b.set(a+i,top-10+r,c)}}b.rect(a-2,top,w+4,1,'#4a2a24')}
    else{b.rect(a-2,top-4,w+4,4,'#a69e96');b.rect(a-2,top-4,w+4,1,'#c9c0b6');b.rect(a,top,w,1,'#5d5550');
      for(let i=0;i<SI(2,5);i++){const rx=a+SI(3,w-4);b.line(rx,top-4,rx,top-4-SI(4,9),'#4b3329')}
      if(sr()<.85)tank(a+SI(6,w-36),top-4)}
    if(sr()<.6){const ax=a+SI(6,w-8),ah=SI(16,26);b.line(ax,top-4,ax,top-4-ah,'#2a2424');b.line(ax-7,top-2-ah,ax+7,top-2-ah,'#2a2424');b.line(ax-4,top+3-ah,ax+4,top+3-ah,'#2a2424')}
    a+=w+(sr()<.5?SI(14,40):SI(0,4))}
  return b.canvas()})();
/* ---------- muro: reboco gasto, tijolo, pixo grande ---------- */
const GL={A:[[[0,1],[.5,0],[1,1]],[[.2,.62],[.8,.62]]],N:[[[0,1],[0,0],[1,1],[1,0]]],M:[[[0,1],[0,0],[.5,.55],[1,0],[1,1]]],V:[[[0,0],[.5,1],[1,0]]],W:[[[0,0],[.25,1],[.5,.35],[.75,1],[1,0]]],
  I:[[[.5,1],[.5,0],[0,.18]]],T:[[[0,0],[1,0]],[[.5,0],[.5,1]]],R:[[[0,1],[0,0],[1,.22],[0,.48],[1,1]]],X:[[[0,0],[1,1]],[[1,0],[0,1]]],K:[[[0,0],[0,1]],[[1,0],[0,.5],[1,1]]],H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.45],[1,.45]]]};
const GK=Object.keys(GL);
const WALLT=(()=>{const h=76,o=12,b=buf(TW,h),n=vnoise(TW,h,32),n2=vnoise(TW,h,8);
  for(let y=o;y<h;y++)for(let i=0;i<TW;i++){const s=n(i,y)*.7+n2(i,y)*.3,dark=Math.max(0,(y-(h-14))/14)*.25;b.set(i,y,shade(mix('#6f6560','#948981',s),(1-dark)*(.95+sr()*.08)))}
  for(let k=0;k<70;k++){const sx=SI(0,TW),len=SI(6,30),c=sr()<.5?'#5f5651':'#6a605a';for(let y=o+4;y<o+4+len;y++)if(sr()<.85)b.set(sx,y,c,170)}
  const bricks=(cx,cy,rx,ry)=>{for(let y=-ry-2;y<=ry+2;y++)for(let i=-rx-2;i<=rx+2;i++){const d=(i/rx)**2+(y/ry)**2+SR(-.3,.3),X=cx+i,Y=cy+y;if(Y<o+4||Y>=h)continue;
      if(d<1){const row=Math.floor(Y/4),off=row%2?4:0,mort=Y%4===3||((X+off)%9===8);b.set(X,Y,mort?'#5b3a31':['#985442','#a25d47','#8d4c3b','#aa6551'][((Math.floor((X+off)/9))*5+row)%4]);if(d>.7&&y<0)b.set(X,Y,'#47302a')}
      else if(d<1.45)b.set(X,Y,shade('#a3978e',.95+sr()*.08))}};
  const PIL=240;
  for(let s=0;s<TW;s+=PIL){for(const [cx,cy] of [[s+7,o+12],[s+7,h-14],[s+20,o+30]])if(sr()<.8)bricks(cx+SI(-6,10),cy,SI(8,14),SI(4,8))}
  for(let k=0;k<7;k++)bricks(SI(0,TW),SI(o+14,h-12),SI(6,13),SI(3,7));
  for(let k=0;k<14;k++){let cx=SI(0,TW),cy=o+5;const L=SI(10,34);for(let s=0;s<L;s++){b.set(cx,cy,'#544b47');cy++;if(sr()<.4)cx+=SI(-1,1)}}
  for(let k=0;k<3;k++){let cx=SI(0,TW),cy=SI(o+24,o+40);for(let s=0;s<SI(40,90);s++){b.set(cx,cy,'#59504b');cx++;if(sr()<.25)cy+=SI(-1,1)}}
  const tag=(x0,base,hg,col,th)=>{let px0=x0;const nl=SI(4,7),gw=Math.max(5,Math.round(hg*SR(.18,.26)));
    for(let k=0;k<nl;k++){for(const stk of GL[GK[SI(0,GK.length-1)]])for(let q=0;q<stk.length-1;q++)b.line(px0+stk[q][0]*gw,base-hg+stk[q][1]*hg,px0+stk[q+1][0]*gw,base-hg+stk[q+1][1]*hg,col,th);
      b.line(px0,base-hg,px0-2,base-hg-SI(3,7),col,th);if(sr()<.5)b.line(px0+gw,base-hg+2,px0+gw+2,base-hg-4,col,th);if(sr()<.4)b.line(px0,base,px0-3,base+3,col,th);px0+=gw+SI(3,5)}
    if(sr()<.7){b.line(x0-2,base+4,px0,base+4,col,th);b.line(px0,base+4,px0-5,base+1,col,th);b.line(px0,base+4,px0-5,base+7,col,th)}return px0};
  const crown=(cx,cy,col)=>{b.line(cx,cy,cx+14,cy,col,2);b.line(cx,cy,cx,cy-8,col,1);b.line(cx,cy-8,cx+4,cy-3,col,1);b.line(cx+4,cy-3,cx+7,cy-10,col,1);b.line(cx+7,cy-10,cx+10,cy-3,col,1);b.line(cx+10,cy-3,cx+14,cy-8,col,1);b.line(cx+14,cy-8,cx+14,cy,col,1);
    for(const q of [2,7,12])b.rect(cx+q,cy+4,2,2,col)};
  const star=(cx,cy,col)=>{b.line(cx-6,cy,cx+6,cy,col);b.line(cx,cy-6,cx,cy+6,col);b.line(cx-4,cy-4,cx+4,cy+4,col);b.line(cx-4,cy+4,cx+4,cy-4,col)};
  for(let s=0;s<TW;s+=PIL){let cx=s+22+SI(0,10);const end=s+PIL-12;
    while(cx<end-50){const r=sr();
      if(r<.18){const col='#2a2224';crown(cx,o+34,col);if(sr()<.6)star(cx+28,o+30,col);cx+=46}
      else{const hg=SI(28,42),col=sr()<.55?'#743228':'#2a2224';const e=tag(cx,o+SI(hg+6,50),hg,col,2);cx=e+SI(10,24)}}}
  for(let s=0;s<TW;s+=PIL){for(let y=o;y<h;y++)for(let i=0;i<14;i++)b.set(s+i,y,shade(i<2?'#a69a92':i>10?'#655b56':'#8e837c',.94+sr()*.08));b.rect(s-1,o-1,16,3,'#aea29a')}
  for(let i=0;i<TW;i++){b.set(i,o,'#bcb1a8');b.set(i,o+1,'#a3978f');b.set(i,o+2,'#9a8e86');b.set(i,o+3,'#544b47');b.set(i,o+4,'#6f6560')}
  for(let k=0;k<5;k++){const cx=SI(0,TW),r=SI(8,15);for(let y=-r;y<=4;y++)for(let i=-r-5;i<=r+5;i++){const d=Math.hypot(i*.7,y)+SR(-1.8,1.8);if(d<r){const l=(-i*.2-y)/r;b.set(cx+i,o+y,l>.6?'#5d7d45':l>.2?'#46663a':l>-.2?'#33502e':'#253c24')}}
    for(let v=0;v<SI(2,5);v++){let vx=cx+SI(-r,r),vy=o+3;for(let s=0;s<SI(6,18);s++){b.set(vx,vy,s%3?'#33502e':'#46663a');vy++;if(sr()<.3)vx+=SI(-1,1)}}}
  return b.canvas()})();
/* ---------- guia e asfalto ---------- */
const GROUND=(()=>{const h=65,b=buf(TW,h),n=vnoise(TW,h,16);
  for(let i=0;i<TW;i++){for(let y=0;y<4;y++)b.set(i,y,shade(y===0?'#b9b2ab':'#a29b95',.95+sr()*.07));for(let y=4;y<8;y++)b.set(i,y,shade('#7e7873',1-(y-4)*.05+sr()*.05));b.set(i,8,'#1c1a1b');b.set(i,9,'#232123')}
  for(let i=0;i<TW;i+=40)b.rect(i,1,1,7,'#827b76');
  for(let y=10;y<h;y++)for(let i=0;i<TW;i++){const v=n(i,y);let c=mix('#29272a','#333033',v);const r=sr();if(r<.035)c='#3b383b';else if(r<.05)c='#232124';b.set(i,y,c)}
  for(let k=0;k<5;k++){const px0=SI(0,TW),py0=SI(14,48),pw=SI(24,60),ph=SI(6,14);for(let y=0;y<ph;y++)for(let i=0;i<pw;i++){const e=Math.min(i,pw-1-i,y,ph-1-y);if(e<2&&sr()<.5)continue;b.set(px0+i,py0+y,shade(mix('#29272a','#333033',n(px0+i,py0+y)),.9+sr()*.06))}}
  for(let k=0;k<8;k++){let cx=SI(0,TW),cy=SI(14,60);for(let s=0;s<SI(8,26);s++){b.set(cx,cy,'#1c1a1d');cx+=1;cy+=SI(-1,1)}}
  return b.canvas()})();
const IMG={};for(const n of ['casas','muro','skatista','obstaculos','pombos']){const im=new Image();im.onload=()=>{im.ok=true};im.src='img/'+n+'.png?v=6';IMG[n]=im}
const SKN={ride0:0,ride1:1,push0:2,push1:3,push2:4,push3:5,duck:6,air:7,flip0:8,flip1:9,flip2:10,fall:11,shape:12};
const spr=(n,dx,dy)=>x.drawImage(IMG.skatista,SKN[n]*140,0,140,110,Math.round(dx),Math.round(dy),140,110);
const OBF={cone:[0,18,24,32],tambor:[1,17,26,37],sacos:[2,7,42,25],cavalete:[3,8,44,22],caixote:[4,16,28,24],pombo:[0,5,22,11]};
const layer=(img,f,y,ext=0)=>{const o=Math.floor((scroll*f+ext)%TW);x.drawImage(img,-o,y);x.drawImage(img,TW-o,y)};

/* ---------- obstáculos (maiores) ---------- */
const OBS={};
OBS.cone=outline(mk(24,33,g=>{const p=(c,i,y)=>{g.fillStyle=c;g.fillRect(i,y,1,1)};
  for(let r=0;r<25;r++){const w=4+Math.round(r*.55),l=12-Math.floor(w/2),band=(r>=7&&r<=10)||(r>=15&&r<=18);
    for(let i=0;i<w;i++){const t=i/w;p(band?(t<.28?'#ffffff':t<.62?'#e8e2d8':'#b3ab9e'):(t<.25?'#ff9a52':t<.6?'#f06a20':'#bd4510'),l+i,r+1)}}
  for(let i=0;i<22;i++){p(i<4?'#f07a30':'#e0601c',i+1,26);for(let y=27;y<30;y++)p(i>17?'#7a2c0a':'#b0420f',i+1,y);p('#5a200a',i+1,30)}
  for(let k=0;k<6;k++)p('#8a4a2a',3+Math.floor(Math.random()*16),18+Math.floor(Math.random()*8))}));
OBS.tambor=outline(mk(28,35,g=>{const cols=['#3c434a','#4f5961','#66717a','#7d8994','#909da8','#9caab4','#909da8','#7d8994','#6b7680','#58626a','#48515a','#3c434a'];
  for(let i=0;i<26;i++)for(let y=4;y<34;y++){g.fillStyle=(y===11||y===23)?'#353c42':(y===12||y===24)?'#a8b5bf':cols[Math.floor(i/26*cols.length)];g.fillRect(i+1,y,1,1)}
  for(let k=0;k<50;k++){g.fillStyle=k%3?'#86492b':'#a05a33';g.fillRect(1+Math.floor(Math.random()*26),18+Math.floor(Math.random()*16),1,1)}
  g.fillStyle='#57616a';g.fillRect(1,2,26,3);g.fillStyle='#a9b4bd';g.fillRect(2,1,24,1);g.fillStyle='#7c8790';g.fillRect(11,0,6,1)}));
OBS.sacos=outline(mk(38,23,g=>{const E=[[12,14,11,8],[26,12,11,10],[19,19,9,4]];
  for(let y=0;y<23;y++)for(let i=0;i<38;i++){let best=null;for(const e of E){const dx=(i-e[0])/e[2],dy=(y-e[1])/e[3],d=dx*dx+dy*dy;if(d<1&&(!best||d<best.d))best={d,l:-dx*.6-dy}}
    if(best){g.fillStyle=best.l>.8?'#66636f':best.l>.35?'#3c3a45':best.l>-.3?'#27252d':'#18161b';g.fillRect(i,y,1,1)}}
  g.fillStyle='#27252d';g.fillRect(11,3,3,4);g.fillRect(25,1,3,4);g.fillStyle='#3c3a45';g.fillRect(9,2,2,1);g.fillRect(14,2,2,1);g.fillRect(23,0,2,1);g.fillRect(28,0,2,1)}));
OBS.cavalete=outline(mk(44,29,g=>{for(let i=0;i<42;i++)for(let y=0;y<8;y++){const red=Math.floor((i+y)/5)%2===0;g.fillStyle=y===0?(red?'#ff5a48':'#ffffff'):y===7?(red?'#a51a14':'#c4bcb0'):(red?'#d8261e':'#efe9df');g.fillRect(i+1,y+2,1,1)}
  g.strokeStyle='#3c3a3e';g.lineWidth=3;g.beginPath();g.moveTo(7,10);g.lineTo(4,27);g.moveTo(10,10);g.lineTo(13,27);g.moveTo(34,10);g.lineTo(31,27);g.moveTo(37,10);g.lineTo(40,27);g.stroke();
  g.fillStyle='#2a282b';g.fillRect(2,26,13,3);g.fillRect(29,26,13,3)}));
OBS.caixote=outline(mk(28,24,g=>{for(let y=0;y<22;y++)for(let i=0;i<26;i++){const slat=y%6,post=i<3||i>22;g.fillStyle=post?(i===0?'#be8a55':'#8e5f34'):slat===5?'#3a2618':slat===0?'#dcaa6e':i>17?'#a06f3f':'#b88550';g.fillRect(i+1,y+1,1,1)}
  g.fillStyle='#4a3324';for(const y of [2,8,14]){g.fillRect(4,y+1,1,1);g.fillRect(21,y+1,1,1)}g.fillStyle='#d9a243';g.fillRect(7,0,4,2);g.fillStyle='#c9442f';g.fillRect(14,0,4,2)}));
const PP={g:'#8f949d',G:'#6c717a',w:'#5d626b',l:'#b4b8bf',n:'#4e8a73',p:'#7a5a8a',o:'#e8a83a',b:'#2a2628'};
const POMBO=[fromRows(["..........ww........",".........www........","........wwww........",".......wwwwg........","......wwwggg........","..nn..gggggggggg....",".bonp.ggggglllllggG.","..nppggggggggggGGGGG","....GGGgggggGGGG...."],PP),
  fromRows(["....................","....................","....................","..nn................",".bonpgggggwwwwwgg...","..nppgggwwwwwwlllgGG","....GGGggggggggGGGGG","....................","...................."],PP),
  fromRows(["....................","..nn................",".bonpgggggggggggg...","..nppgggglllllgggGGG","....GGGgwwwwwwggGGG.","........wwwwww......","..........www.......","...........w........","...................."],PP)];
const OB={cone:[22,31,OBS.cone],tambor:[26,33,OBS.tambor],sacos:[36,21,OBS.sacos],cavalete:[42,27,OBS.cavalete],caixote:[26,22,OBS.caixote],pombo:[20,9,null]};

/* ---------- skatista (boneco articulado, pixelado a cada quadro) ---------- */
const S=1.36,PW=140,PH=108,OX=68,OY=100,OL='#1a1210';
const PC=document.createElement('canvas');PC.width=PW;PC.height=PH;const pg=PC.getContext('2d',{willReadFrequently:true});
const QP=['#1a1210','#8a5636','#6b4027','#a8714a','#d9a43c','#a97a22','#f0c25e','#3c5a86','#2b4064','#5274a6','#d8261e','#9c1712','#f1ece4','#c8c0b4','#1f1d24','#3a3742','#eeeae2','#bdb6aa','#e3211c','#2a1c16'].map(hex);
const add=(p,a,l)=>[p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l];
const seg=(a,b,w,c)=>{pg.strokeStyle=c;pg.lineWidth=w;pg.lineCap='round';pg.beginPath();pg.moveTo(OX+a[0],OY+a[1]);pg.lineTo(OX+b[0],OY+b[1]);pg.stroke()};
const dot=(p,r,c)=>{pg.fillStyle=c;pg.beginPath();pg.arc(OX+p[0],OY+p[1],r,0,7);pg.fill()};
const px1=(p,c,w=1,h=1)=>{pg.fillStyle=c;pg.fillRect(Math.round(OX+p[0]),Math.round(OY+p[1]),w,h)};
function ik(h,f,l1,l2){const dx=f[0]-h[0],dy=f[1]-h[1],d=Math.min(Math.hypot(dx,dy),l1+l2-.01),base=Math.atan2(dy,dx),o=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*Math.max(d,.01)))));return add(h,base-o,l1)}
function leg(hip,foot,far){const L1=11*S,k=ik(hip,foot,L1,L1),J=far?'#2b4064':'#3c5a86',Sh=far?'#bdb6aa':'#eeeae2',a=[foot[0]-4*S,foot[1]-2.2],b=[foot[0]+5*S,foot[1]-2.2];
  if(!far){seg(hip,k,5*S+2,OL);seg(k,foot,4.4*S+2,OL);seg(a,b,4*S+2,OL)}seg(hip,k,5*S,J);seg(k,[foot[0],foot[1]-3],4.4*S,J);
  if(!far){seg([k[0]+1,k[1]-1],[k[0]+(hip[0]-k[0])*.35+1,k[1]+(hip[1]-k[1])*.35-1],1.4,'#5274a6');seg([foot[0]-1,foot[1]-6],[foot[0]+3,foot[1]-6],1.6,'#2b4064')}
  seg(a,b,4*S,Sh);seg([a[0],b[1]+1.6],[b[0],b[1]+1.6],1.3,far?'#9c958a':'#bdb6aa');px1([foot[0]-1,foot[1]-4.5],'#e3211c',3,1);if(!far)px1([foot[0]+3,foot[1]-5],'#c8c0b4',1,1)}
function arm(sh,ua,fa,far){const el=add(sh,ua,7.5*S),hd=add(el,fa,7*S),Sk=far?'#6b4027':'#8a5636';
  if(!far){seg(sh,el,3.2*S+2,OL);seg(el,hd,3*S+2,OL);dot(hd,2*S+1,OL)}seg(sh,el,3.2*S,Sk);seg(el,hd,3*S,Sk);seg(sh,add(sh,ua,4*S),5.2*S,far?'#a97a22':'#d9a43c');dot(hd,2*S,Sk)}
function puppet(P){pg.clearRect(0,0,PW,PH);const sc=p=>[p[0]*S,p[1]*S],hip=sc(P.hip),bf=sc(P.bf),ff=sc(P.ff),L=P.lean,up=[Math.sin(L),-Math.cos(L)],fw=[Math.cos(L),Math.sin(L)],bk=[-fw[0],-fw[1]];
  const neck=[hip[0]+up[0]*14*S,hip[1]+up[1]*14*S],sh=[neck[0]-up[0]*2,neck[1]-up[1]*2],hd=add(neck,L-Math.PI/2+.15+(P.ht||0),6.8*S),mid=[(hip[0]+neck[0])/2,(hip[1]+neck[1])/2];
  arm(sh,P.ba[0],P.ba[1],true);leg(hip,bf,true);
  pg.save();pg.translate(OX+mid[0]+bk[0]*5.8*S,OY+mid[1]+bk[1]*5.8*S);pg.rotate(L);pg.scale(S,S);
  pg.fillStyle=OL;pg.fillRect(-4.8,-8.8,9.6,17.6);pg.fillStyle='#d8261e';pg.fillRect(-3.8,-7.8,7.6,15.6);pg.fillStyle='#9c1712';pg.fillRect(-3.8,-7.8,7.6,3.2);pg.fillRect(2.4,-4.6,1.4,12.4);
  pg.fillStyle='#f1ece4';pg.fillRect(-3.8,-1.6,7.6,3);pg.fillRect(-3.8,5,7.6,2.8);pg.fillStyle='#c8c0b4';pg.fillRect(-3.8,1,7.6,.7);pg.fillStyle='#1a1210';pg.fillRect(-3,-4.2,4.5,.7);pg.restore();
  seg(hip,neck,9*S+2,OL);seg(hip,neck,9*S,'#d9a43c');
  seg([hip[0]+fw[0]*4,hip[1]+fw[1]*4],[neck[0]+fw[0]*4,neck[1]+fw[1]*4],2,'#f0c25e');seg([hip[0]+bk[0]*3.8,hip[1]+bk[1]*3.8],[neck[0]+bk[0]*3.8,neck[1]+bk[1]*3.8],3,'#a97a22');
  seg([mid[0]+fw[0]*1-up[0]*2,mid[1]+fw[1]*1-up[1]*2],[mid[0]+fw[0]*4-up[0]*6,mid[1]+fw[1]*4-up[1]*6],1.2,'#a97a22');
  seg([neck[0]+bk[0]*3.5,neck[1]+bk[1]*3.5],[mid[0]+fw[0]*3-up[0]*4,mid[1]+fw[1]*3-up[1]*4],2,'#9c1712');
  seg([hip[0]-up[0]*1+bk[0]*4,hip[1]-up[1]*1+bk[1]*4],[hip[0]-up[0]*1+fw[0]*4,hip[1]-up[1]*1+fw[1]*4],2.2,'#2a1c16');
  dot(hd,4.6*S+1.2,OL);dot(hd,4.6*S,'#8a5636');dot([hd[0]+2,hd[1]+2.5],2.2,'#6b4027');dot([hd[0]-4.5,hd[1]+2],2.4,'#1a1210');dot([hd[0]-5.5,hd[1]+4.5],1.6,'#1a1210');
  pg.save();pg.translate(OX+hd[0],OY+hd[1]);pg.rotate(L*.6+(P.ht||0));pg.scale(S,S);pg.fillStyle=OL;pg.beginPath();pg.arc(0,-.4,5.6,Math.PI,0);pg.fill();pg.fillStyle='#1f1d24';pg.beginPath();pg.arc(0,-.5,4.9,Math.PI,0);pg.fill();
  pg.fillRect(1,-1.7,7,1.8);pg.fillStyle='#3a3742';pg.fillRect(-2.5,-4.3,3.5,1);pg.fillStyle='#e3211c';pg.fillRect(-.5,-3.2,1.4,1.2);pg.restore();
  px1([hd[0]+3,hd[1]+.5],OL,1,2);px1([hd[0]+2,hd[1]-.8],'#2a1c16',2,1);px1([hd[0]-1.5,hd[1]+.5],'#6b4027',2,3);px1([hd[0]+5.8,hd[1]+1.5],'#a8714a',1,1);px1([hd[0]+3,hd[1]+4],'#6b4027',2,1);
  leg(hip,ff,false);arm(sh,P.fa[0],P.fa[1],false);
  const im=pg.getImageData(0,0,PW,PH),d=im.data;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<120){d[i+3]=0;continue}d[i+3]=255;let bi=0,bd=1e9;for(let k=0;k<QP.length;k++){const q=QP[k],e=(d[i]-q[0])**2+(d[i+1]-q[1])**2+(d[i+2]-q[2])**2;if(e<bd){bd=e;bi=k}}d[i]=QP[bi][0];d[i+1]=QP[bi][1];d[i+2]=QP[bi][2]}
  const a=new Uint8Array(PW*PH);for(let i=0;i<PW*PH;i++)a[i]=d[i*4+3]?1:0;
  for(let y=1;y<PH-1;y++)for(let i=1;i<PW-1;i++){const j=y*PW+i;if(!a[j]&&(a[j-1]||a[j+1]||a[j-PW]||a[j+PW])){d[j*4]=26;d[j*4+1]=18;d[j*4+2]=16;d[j*4+3]=255}}
  pg.putImageData(im,0,0)}
const FY=-7.2;
function pose(){const t=fr;
  if(dead)return{hip:[-1,-24],lean:-.3,bf:[-11,-16],ff:[9,-5],ba:[-2.3,-2.8],fa:[-.9,-.4],ht:-.2};
  if(!ground){const lift=(flipA>0&&flipA<.6)?2.5:0;return{hip:[-1,-25],lean:.12,bf:[-9,FY-1-lift],ff:[8,FY-1-lift],ba:[3.35,3.1],fa:[-.18,-.05]}}
  if(duck)return{hip:[-4,-16],lean:.95,bf:[-9,FY],ff:[8,FY],ba:[1.0,.5],fa:[.85,.35],ht:.25};
  const cyc=t%170;if((st==='playing'||st==='menu')&&cyc<96){const p=(cyc%48)/48;let bf;
    if(p<.18){const q=p/.18;bf=[-9+q*3,FY+q*(-FY-1)]}else if(p<.62){const q=(p-.18)/.44;bf=[-6-q*11,-1]}else{const q=(p-.62)/.38;bf=[-17+q*8,-1+(FY+1)*q-5*Math.sin(Math.PI*q)]}
    const s=Math.sin(p*Math.PI*2);return{hip:[-2,-19.5+Math.abs(s)*.6],lean:.42,bf,ff:[6,FY],ba:[2.0-.55*s,1.6],fa:[1.05+.55*s,.7]}}
  const b=Math.sin(t/14)*.6;return{hip:[-1,-26+b],lean:.18,bf:[-9,FY],ff:[8,FY],ba:[1.95+b*.1,1.55],fa:[1.2-b*.1,.85]}}
function board(bx,by,a){const c=Math.cos(a*Math.PI*2);bx=Math.round(bx);by=Math.round(by);const r=(px,py,w,h,col)=>{x.fillStyle=col;x.fillRect(px,py,w,h)};
  if(Math.abs(c)<.3){r(bx-21,by,43,3,OL);r(bx-20,by+1,41,1,'#c9824a');return}
  const wheels=(yy)=>{for(const q of [-15,9]){r(bx+q-1,yy-1,8,6,OL);r(bx+q,yy,6,4,'#efe3c2');r(bx+q+4,yy,2,4,'#c9b98f');r(bx+q,yy,6,1,'#fff6dc')}};
  if(c>0){r(bx-23,by-2,47,4,OL);r(bx-22,by-3,3,2,OL);r(bx+20,by-3,3,2,OL);r(bx-21,by-2,2,1,'#1c1a1c');r(bx+20,by-2,2,1,'#1c1a1c');r(bx-21,by-1,43,1,'#1c1a1c');r(bx-21,by,43,1,'#c9824a');
    for(let i=-21;i<22;i+=6)r(bx+i,by+1,3,1,'#d8261e');for(let i=-18;i<22;i+=6)r(bx+i,by+1,3,1,'#f1ece4');
    for(const q of [-15,9]){r(bx+q-1,by+2,8,2,OL);r(bx+q,by+2,6,1,'#9a9ca3');r(bx+q+1,by+3,4,1,'#5c5e64')}wheels(by+4)}
  else{wheels(by-5);for(const q of [-15,9])r(bx+q,by-2,6,1,'#9a9ca3');r(bx-23,by-1,47,4,OL);r(bx-22,by,45,1,'#c9824a');for(let i=-22;i<23;i+=6)r(bx+i,by+1,3,1,'#d8261e');for(let i=-19;i<23;i+=6)r(bx+i,by+1,3,1,'#f1ece4')}}

/* ---------- estado ---------- */
let st='menu',prev='menu',spd,dist,ob,next,py,vy,ground,holdJ=false,holdT,duck=false,flipA,fr=0,deadT,shake,parts,lastM,dead,scroll=0,best=0;
function reset(){spd=3.3;dist=0;ob=[];next=240;py=0;vy=0;ground=true;holdT=0;flipA=0;deadT=0;shake=0;parts=[];lastM=0;dead=null}
reset();
const MPX=12;

/* ---------- som ---------- */
let AC=null,mute=false;try{mute=localStorage.getItem('snr-mute')==='1'}catch(e){}
const bSom=document.getElementById('bSom');const somTxt=()=>bSom.textContent='Som: '+(mute?'desligado':'ligado');somTxt();
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{})}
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
function toggleMute(){mute=!mute;try{localStorage.setItem('snr-mute',mute?'1':'0')}catch(e){}somTxt()}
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
function spawn(){const m=dist/MPX;const t=(m>250&&Math.random()<.24)?'pombo':['cone','tambor','sacos','cavalete','caixote'][Math.random()*5|0];const d=OB[t];
  const f=(t==='pombo'?IMG.pombos.ok:IMG.obstaculos.ok)&&OBF[t],w=f?f[2]:d[0],h=f?f[3]:d[1];const o={t,x:W+10,w,h,y:t==='pombo'?GY-73:GY-h};ob.push(o);
  if(t!=='pombo'&&m>450&&Math.random()<.25){const c=IMG.obstaculos.ok?OBF.cone:[0,0,22,31];ob.push({t:'cone',x:W+18+o.w,w:c[2],h:c[3],y:GY-c[3]})}
  next=R(200,330)+spd*36}
function box(){if(IMG.skatista.ok){if(ground&&duck)return{x:PX-18,y:GY-53,w:36,h:53};if(!ground)return{x:PX-16,y:GY+py-67,w:32,h:67};return{x:PX-15,y:GY-76,w:30,h:76}}
  if(ground&&duck)return{x:PX-11,y:GY-44,w:34,h:44};if(!ground)return{x:PX-12,y:GY+py-62,w:27,h:62};return{x:PX-11,y:GY-66,w:27,h:66}}
function die(){st='dead';shake=5;snd('hit');dead={x:PX,y:GY+py,vx:1.8,vy:-3.4,a:0,bx:PX,by:GY-8+py,bvx:4,bvy:-2.4,ba:0};
  for(let i=0;i<14;i++)parts.push({x:PX+R(-6,12),y:GY-2,vx:R(-1,3),vy:R(-2.6,-.6),l:R(18,34),c:i%2?'#c9b9a8':'#8d8079'})}
function dust(){for(let i=0;i<7;i++)parts.push({x:PX+R(-18,18),y:GY-1,vx:R(-2,-.4),vy:R(-1,-.2),l:R(10,20),c:'#9a8e84'})}
function update(k){fr+=k;
  if(st==='menu'){scroll+=1.6*k;return}
  if(st==='playing'){spd=Math.min(9,spd+.001*k);const dx=spd*k;dist+=dx;scroll+=dx;
    if(!ground){const g=duck?.7:(holdJ&&holdT<14)?.1:.26;if(holdJ)holdT+=k;vy+=g*k;py+=vy*k;flipA+=k/40;if(py>=0){py=0;vy=0;ground=true;flipA=0;dust();snd('land')}}
    next-=dx;if(next<=0)spawn();
    for(const o of ob)o.x-=dx*(o.t==='pombo'?1.3:1);ob=ob.filter(o=>o.x>-40);
    const b=box();for(const o of ob){if(b.x<o.x+o.w-2&&b.x+b.w>o.x+2&&b.y<o.y+o.h-2&&b.y+b.h>o.y+2){die();break}}
    const m=Math.floor(dist/MPX);if(m>=lastM+100){lastM=m-m%100;snd('blip')}hD.textContent=pad5(m)}
  if(dead){deadT+=k;spd*=Math.pow(.94,k);scroll+=spd*k;for(const o of ob)o.x-=spd*k;const d=dead;
    d.vy+=.22*k;d.x+=d.vx*k;d.y+=d.vy*k;if(d.y<GY)d.a+=.17*k;if(d.y>=GY){d.y=GY;d.vy=0;d.vx*=.85}
    const bf=IMG.skatista.ok?GY-5:GY-8;d.bvy+=.28*k;d.bx+=d.bvx*k;d.by+=d.bvy*k;if(d.by<bf)d.ba+=.32*k;if(d.by>bf){d.by=bf;d.bvy*=-.35;d.bvx*=.9;d.ba*=.6}
    if(st==='dead'&&deadT>55)screen(entraNoTop(Math.floor(dist/MPX))?'nome':'over')}
  for(const p of parts){p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.07*k;p.l-=k}parts=parts.filter(p=>p.l>0)}
function drawOb(o){const a=Math.round(o.x);if(o.t!=='pombo'&&IMG.obstaculos.ok){const f=OBF[o.t];x.fillStyle='rgba(10,8,8,.35)';x.fillRect(a-2,GY,o.w+4,2);x.drawImage(IMG.obstaculos,f[0]*60,0,60,40,a-f[1],GY-40,60,40);return}if(o.t==='pombo'&&IMG.pombos.ok){const q=[0,1,2,1][Math.floor(fr/5)%4];x.drawImage(IMG.pombos,q*32,0,32,24,a-5,o.y-7,32,24);return}if(o.t==='pombo'){const f=Math.floor(fr/5)%4;x.drawImage(POMBO[[0,1,2,1][f]],a-1,o.y-1);return}
  const s=OB[o.t][2];x.fillStyle='rgba(10,8,8,.35)';x.fillRect(a-1,GY,o.w+3,2);x.drawImage(s,a-1,o.y-1)}
function skater(){
  if(IMG.skatista.ok){if(dead){const d=dead;x.save();x.translate(Math.round(d.bx),Math.round(d.by));x.rotate(d.ba);spr('shape',-70,-100);x.restore();
      x.save();x.translate(Math.round(d.x),Math.round(d.y)-40);x.rotate(d.a);spr('fall',-70,-65);x.restore();return}
    const y0=GY+Math.round(py),hgt=-py;x.fillStyle='rgba(10,8,8,.4)';const sw=Math.max(16,50-hgt*.3);x.fillRect(Math.round(PX-sw/2),GY,Math.round(sw),2);
    let n;if(!ground)n=(flipA>.2&&flipA<.5)?'flip1':'air';else if(duck)n='duck';else{const cyc=fr%170;n=((st==='playing'||st==='menu')&&cyc<96)?'push'+Math.floor((cyc%48)/12):(Math.floor(fr/14)%2?'ride1':'ride0')}
    spr(n,PX-70,y0-105);return}
  if(dead){const d=dead;x.save();x.translate(Math.round(d.bx),Math.round(d.by)+2);x.rotate(d.ba);board(0,-2,0);x.restore();
    puppet(pose());x.save();x.translate(Math.round(d.x),Math.round(d.y)-28);x.rotate(d.a);x.drawImage(PC,-OX,-OY+28);x.restore();return}
  const y0=GY+Math.round(py),hgt=-py;x.fillStyle='rgba(10,8,8,.4)';const sw=Math.max(14,44-hgt*.3);x.fillRect(Math.round(PX-sw/2),GY,Math.round(sw),2);
  board(PX,y0-8-(!ground&&flipA>0&&flipA<.6?3:0),ground?0:Math.min(flipA*1.6,1));puppet(pose());x.drawImage(PC,PX-OX,y0-OY);
  if(ground&&!duck){const sp=Math.floor(fr/3)%2;x.fillStyle='#8d7f73';x.fillRect(PX-14+sp,GY-2,1,1);x.fillRect(PX+10+sp,GY-2,1,1)}}
function draw(){x.save();if(shake>.2){x.translate(Math.round(R(-1,1)*shake),Math.round(R(-1,1)*shake));shake*=.86}
  x.drawImage(SKY,0,0);layer(CLOUD,.03,0,fr*.05);layer(FAR,.08,46);layer(MID,.2,98);if(IMG.casas.ok)layer(IMG.casas,.45,10);else layer(NEAR,.45,26);if(IMG.muro.ok)layer(IMG.muro,1,130);else{layer(WALLT,1,130);layer(GROUND,1,205)}
  for(const o of ob)drawOb(o);skater();for(const p of parts){x.fillStyle=p.c;x.globalAlpha=Math.min(1,p.l/14);x.fillRect(Math.round(p.x),Math.round(p.y),1,1)}x.globalAlpha=1;
  const v=x.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(20,10,30,.18)');v.addColorStop(.55,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=v;x.fillRect(0,0,W,H);x.restore()}
let last=performance.now();
function loop(t){const dt=Math.min(50,t-last);last=t;if(st!=='paused'&&st!=='rec')update(dt/16.667);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}
