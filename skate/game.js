/* Skate na rua — jogo em pixel art (480×270), tudo desenhado em código. */
{
const cv=document.getElementById('c'),x=cv.getContext('2d');
const W=480,H=270,GY=246,PX=84,TW=960;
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

/* ---------- céu (fixo) ---------- */
const SKY=(()=>{const b=buf(W,160),st=['#1d1b38','#272444','#363052','#4a395c','#64425f','#844e60','#a85d5e','#c9715c','#e08c62','#efa96f','#f6c385'];
  for(let y=0;y<160;y++)for(let i=0;i<W;i++){const t=Math.min(1,y/152)*(st.length-1),k=Math.floor(t),f=t-k;b.set(i,y,st[Math.min(st.length-1,k+((f*16>BAY[(y%4)*4+i%4])?1:0))])}
  for(let i=0;i<40;i++)b.set(SI(0,W-1),SI(0,40),sr()<.3?'#f3e6d6':'#8f84a8');
  const sx=352,sy=150;for(let y=sy-26;y<160;y++)for(let i=sx-40;i<sx+40;i++){const r=Math.hypot(i-sx,y-sy);if(r<15)b.set(i,y,r<13?'#ffe3b0':'#ffd08f');else if(r<30&&(r-15)/15*16<BAY[(y%4)*4+i%4])b.set(i,y,'#f9bd7c')}
  return b.canvas()})();
const CLOUD=(()=>{const h=112,b=buf(TW,h),m=new Uint8Array(TW*h);
  for(let n=0;n<34;n++){const cx=SR(0,TW),cy=SR(8,100),k=SI(3,7),base=SR(14,46);
    for(let j=0;j<k;j++){const ex=cx+SR(-base,base),ey=cy+SR(-3,3),rx=SR(8,base*.9),ry=SR(2.2,5.5)*(cy>60?1.15:.85);
      for(let y=Math.floor(ey-ry);y<=ey+ry;y++)for(let i=Math.floor(ex-rx);i<=ex+rx;i++){const dx=(i-ex)/rx,dy=(y-ey)/ry;if(dx*dx+dy*dy<1&&y>=0&&y<h)m[y*TW+(((i%TW)+TW)%TW)]=1}}}
  const M=(i,y)=>y>=0&&y<h&&m[y*TW+(((i%TW)+TW)%TW)];
  for(let y=0;y<h;y++)for(let i=0;i<TW;i++){if(!M(i,y))continue;const t=y/h,base=mix('#302a4c','#6a4665',t),lit=mix('#57405f','#c0716a',t),rim=mix('#7b5068','#efa074',t);
    let c=base;if(!M(i,y+1))c=rim;else if(!M(i,y+2))c=lit;else if(!M(i,y+3)&&BAY[(y%4)*4+i%4]<8)c=lit;else if(!M(i,y-1))c=mix(base,'#1d1b38',.25);b.set(i,y,c)}
  return b.canvas()})();
/* ---------- cidade ao fundo ---------- */
const FAR=(()=>{const h=80,b=buf(TW,h);let a=0;
  while(a<TW){const w=SI(7,24),bh=sr()<.15?SI(48,74):SI(14,46),top=h-bh,col=sr()<.5?'#5a4f6f':'#544a69';
    b.rect(a,top,w,bh,col);b.rect(a+w-2,top,2,bh,'#4a4161');b.rect(a,top,w,1,'#6c6084');
    for(let y=top+3;y<h-2;y+=3)for(let i=a+2;i<a+w-2;i+=3)if(sr()<.1)b.set(i,y,sr()<.6?'#e0a46e':'#f3cf93');
    if(sr()<.35)b.line(a+SI(2,w-2),top,a+SI(2,w-2),top-SI(4,12),'#4a4161');
    a+=w+SI(-2,3)}
  return b.canvas()})();
const MID=(()=>{const h=56,b=buf(TW,h);
  for(const row of [0,1]){let a=SI(0,20);const bot=row?h:h-9,haze=row?.18:.4;
    while(a<TW){const w=SI(9,24),bh=SI(8,row?22:30),top=bot-bh,wall=mix(['#7d5a5c','#87696b','#715d69','#8d6658','#6b5f70'][SI(0,4)],'#a2646a',haze);
      b.rect(a,top,w,bh,wall);b.rect(a,top,w,1,mix(wall,'#e8b590',.25));b.rect(a+w-1,top,1,bh,shade(wall,.82));
      for(let y=top+3;y<bot-2;y+=5)for(let i=a+2;i<a+w-3;i+=5)b.rect(i,y,2,2,sr()<.28?'#f0b06c':shade(wall,.62));
      if(sr()<.55){const cx=a+SI(1,w-6);b.rect(cx,top-3,5,3,mix('#3e5a8c','#a2646a',haze));b.rect(cx,top-3,5,1,mix('#6487c0','#a2646a',haze))}
      if(sr()<.2)b.line(a+2,top,a+2,top-SI(4,8),shade(wall,.6));
      a+=w+SI(0,2)}}
  return b.canvas()})();
/* ---------- casas de bloco perto do muro ---------- */
const NEAR=(()=>{const h=104,b=buf(TW,h),bot=h;
  const brick=(x0,y0,w,hh)=>{for(let y=0;y<hh;y++)for(let i=0;i<w;i++){const row=Math.floor(y/3),off=row%2?4:0;const mort=y%3===2||((i+off)%8===7);
      b.set(x0+i,y0+y,mort?'#6a3a2d':['#9c5440','#a65d45','#924c3a','#b0664b','#9a5a44'][(Math.floor((i+off)/8)*7+row*3)%5])}};
  const tree=(cx,cy,r)=>{for(let y=-r;y<=r;y++)for(let i=-r-3;i<=r+3;i++){const d=Math.hypot(i*.8,y)+SR(-1.5,1.5);if(d<r){const l=(-i*.3-y)/r;b.set(cx+i,cy+y,l>.5?'#5a7d45':l>0?'#41613a':l>-.5?'#304a2d':'#223822')}}};
  let a=0;
  while(a<TW){const w=SI(58,104),floors=SI(2,3),fh=22,top=bot-floors*fh-5,style=sr();
    const pl=['#8e8681','#9c8f84','#a69483','#837c7e','#b29b85','#8a8176'][SI(0,5)],n=vnoise(TW,h,8);
    if(style<.3)brick(a,top,w,bot-top);
    else{for(let y=top;y<bot;y++)for(let i=a;i<a+w;i++){const v=n(i,y)*.16+sr()*.06;b.set(i,y,shade(pl,.9+v))}
      if(style<.6)for(let p=0;p<2;p++){const px0=a+SI(4,w-24),py0=top+SI(6,bot-top-14),pw=SI(10,22),ph=SI(6,12);brick(px0,py0,pw,ph);b.rect(px0,py0-1,pw,1,shade(pl,1.12))}}
    for(let i=0;i<3;i++){const sx=a+SI(3,w-4);for(let y=top+4;y<top+4+SI(6,18);y++)b.set(sx,y,shade(pl,.8),120)}
    b.rect(a+w-2,top,2,bot-top,shade(style<.3?'#9c5440':pl,.78));b.rect(a,top,1,bot-top,shade(style<.3?'#9c5440':pl,1.1));
    b.rect(a-1,top-3,w+2,3,'#a69e96');b.rect(a-1,top-3,w+2,1,'#c6bdb3');b.rect(a,top,w,1,'#5d5550');
    for(let f=0;f<floors;f++){const wy=top+4+f*fh,nw=w>80?3:2;for(let k=0;k<nw;k++){const wx=a+Math.round((k+.5)*w/nw)-6;if(wx+12>a+w-3)continue;
      b.rect(wx-1,wy-1,14,14,'#c9c0b5');const lit=sr()<.38;
      for(let y=0;y<12;y++)for(let i=0;i<12;i++)b.set(wx+i,wy+y,lit?mix('#f8cc84','#d98a4a',y/12):(y<4&&i<6?'#3d3546':'#2a2431'));
      b.rect(wx+6,wy,1,12,'#3a2f2f');b.rect(wx,wy+6,12,1,'#3a2f2f');
      if(sr()<.35)for(let i=1;i<12;i+=3)b.rect(wx+i,wy,1,12,'#1e1a1d');
      b.rect(wx-2,wy+13,16,1,'#d8cfc3');b.rect(wx-2,wy+14,16,1,shade(pl,.7))}}
    for(let i=0;i<SI(2,5);i++){const rx=a+SI(2,w-3),rh=SI(3,7);b.line(rx,top-3,rx+(sr()<.3?1:0),top-3-rh,'#4a3328');if(sr()<.4)b.set(rx+1,top-3-rh,'#4a3328')}
    if(sr()<.8){const cw=18,cx=a+SI(4,w-cw-4),cy=top-3-14;b.rect(cx+2,cy+12,cw-4,2,'#7a706a');
      const cols=['#24406b','#2f5288','#3b64a3','#4d79bb','#5a88c6','#4d79bb','#3b64a3','#2f5288','#24406b'];
      for(let i=0;i<cw;i++){const c=cols[Math.floor(i/cw*cols.length)];for(let y=2;y<12;y++)b.set(cx+i,cy+y,y===6?shade(c,.85):c)}
      b.rect(cx-1,cy+1,cw+2,2,'#2d4a7a');b.rect(cx,cy,cw,1,'#6d93cf');b.rect(cx+6,cy-1,6,1,'#2d4a7a')}
    if(sr()<.55){const ax=a+SI(6,w-6),ah=SI(12,20);b.line(ax,top-3,ax,top-3-ah,'#2a2424');b.line(ax-5,top-3-ah+2,ax+5,top-3-ah+2,'#2a2424');b.line(ax-3,top-3-ah+6,ax+3,top-3-ah+6,'#2a2424')}
    if(sr()<.3){const ly=top-8,lx=a+4;b.line(lx,ly,lx+w-8,ly+1,'#2a2424');for(let i=lx+4;i<lx+w-12;i+=SI(7,11))b.rect(i,ly+1,SI(3,5),SI(4,7),['#d8261e','#efe9df','#3c6fa6','#e0a33a','#4e8a73'][SI(0,4)])}
    if(sr()<.4)tree(a+w+SI(-4,4),bot-SI(12,26),SI(8,14));
    a+=w+SI(-6,6)}
  return b.canvas()})();
/* ---------- muro (com pixo, lambe-lambe e tijolo aparecendo) ---------- */
const GL={A:[[[0,1],[.5,0],[1,1]],[[.2,.62],[.8,.62]]],N:[[[0,1],[0,0],[1,1],[1,0]]],M:[[[0,1],[0,0],[.5,.55],[1,0],[1,1]]],V:[[[0,0],[.5,1],[1,0]]],W:[[[0,0],[.25,1],[.5,.35],[.75,1],[1,0]]],
  I:[[[.5,1],[.5,0],[0,.18]]],T:[[[0,0],[1,0]],[[.5,0],[.5,1]]],L:[[[0,0],[0,1],[1,1]]],R:[[[0,1],[0,0],[1,.22],[0,.48],[1,1]]],X:[[[0,0],[1,1]],[[1,0],[0,1]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.5],[.8,.5]]],K:[[[0,0],[0,1]],[[1,0],[0,.5],[1,1]]]};
const GK=Object.keys(GL);
const WALLT=(()=>{const h=87,o=16,b=buf(TW,h),n=vnoise(TW,h,24),n2=vnoise(TW,h,6);
  for(let y=o;y<h;y++)for(let i=0;i<TW;i++){const s=n(i,y)*.75+n2(i,y)*.25,g=1-Math.max(0,(y-(h-16))/16)*.28;let c=mix('#6d635e','#978b83',s);c=shade(c,g*(.94+sr()*.1));if(y>h-4)c=mix(c,'#4f5040',.35);b.set(i,y,c)}
  const bricks=(cx,cy,rx,ry)=>{for(let y=-ry-1;y<=ry+1;y++)for(let i=-rx-1;i<=rx+1;i++){const d=(i/rx)**2+(y/ry)**2+SR(-.25,.25);const X=cx+i,Y=cy+y;
      if(d<1){const row=Math.floor(Y/4),off=row%2?3:0,mort=Y%4===3||((X+off)%7===6);b.set(X,Y,mort?'#5e3a30':['#9a5542','#a35d47','#8f4d3b','#ab6550'][((Math.floor((X+off)/7))*5+row)%4]);if(d>.78&&y<0)b.set(X,Y,'#4a2e26')}
      else if(d<1.35)b.set(X,Y,shade('#a89c93',.96+sr()*.08))}};
  for(let k=0;k<10;k++)bricks(SI(0,TW),SI(o+14,h-14),SI(6,15),SI(3,8));
  for(let k=0;k<16;k++){let cx=SI(0,TW),cy=o+5;for(let s=0;s<SI(8,28);s++){b.set(cx,cy,'#574d48');cy++;cx+=SI(-1,1);if(sr()<.08){let bx=cx,by=cy;for(let t=0;t<6;t++){bx+=SI(0,1);by+=1;b.set(bx,by,'#5f5550')}}}}
  const tag=(x0,base,hg,col,th)=>{let px0=x0;const nl=SI(4,8),gw=Math.max(4,Math.round(hg*SR(.22,.32)));
    for(let k=0;k<nl;k++){for(const st of GL[GK[SI(0,GK.length-1)]]){for(let s=0;s<st.length-1;s++)b.line(px0+st[s][0]*gw,base-hg+st[s][1]*hg,px0+st[s+1][0]*gw,base-hg+st[s+1][1]*hg,col,th)}
      if(sr()<.4)b.line(px0,base-hg,px0-2,base-hg-3,col,th);px0+=gw+SI(2,3)}
    if(sr()<.6){b.line(x0,base+3,px0,base+3,col,1);b.line(px0,base+3,px0-3,base+1,col,1)}return px0};
  const bomb=(x0,y0)=>{const L=SI(3,4),fill=['#c83a2e','#e8e2d6','#3c6fa6','#d9a43c'][SI(0,3)],ink='#1d1919';
    const B2=buf(L*12+8,26);for(let k=0;k<L;k++){const cx=4+k*12+6,cy=13;for(let y=-11;y<=11;y++)for(let i=-7;i<=7;i++){if((i/7)**2+(y/11)**2<1)B2.set(cx+i,cy+y,(i<-3&&y<-4)?mix(fill,'#ffffff',.35):fill)}}
    for(let y=0;y<26;y++)for(let i=0;i<L*12+8;i++){if(B2.on(i,y))b.set(x0+i,y0+y,`#${[0,1,2].map(q=>B2.d[(y*B2.w+i)*4+q].toString(16).padStart(2,'0')).join('')}`);
      else if(B2.on(i-1,y)||B2.on(i+1,y)||B2.on(i,y-1)||B2.on(i,y+1))b.set(x0+i,y0+y,ink)}
    for(let k=0;k<L;k++)b.line(x0+4+k*12+6,y0+8,x0+4+k*12+6,y0+18,ink,1)};
  const poster=(x0,y0)=>{const pw=SI(14,20),ph=SI(18,24),pc=['#e9dcc5','#d8c94a','#e06a3a','#e9dcc5','#9fc3c9'][SI(0,4)];
    for(let y=0;y<ph;y++)for(let i=0;i<pw;i++){if(y>ph-4&&sr()<(y-(ph-4))/4)continue;b.set(x0+i,y0+y,shade(pc,.93+sr()*.1))}
    b.rect(x0+2,y0+3,pw-4,3,'#2a2026');for(let y=y0+9;y<y0+ph-5;y+=3)b.rect(x0+2,y,SI(5,pw-4),1,'#5a4a4a');b.rect(x0+pw,y0+1,1,ph-2,'#4f4642')};
  const PIL=192;
  for(let s=0;s<TW;s+=PIL){const seg0=s+14,seg1=s+PIL-4;let cx=seg0+SI(2,14);
    while(cx<seg1-30){const r=sr();
      if(r<.16){bomb(cx,o+16);cx+=60}
      else if(r<.32){poster(cx,o+SI(10,24));if(sr()<.5)poster(cx+SI(4,10),o+SI(12,28));cx+=34}
      else{const hg=SI(16,30),col=['#7c2a22','#1d1919','#2a2026','#8f2f25','#1d1919'][SI(0,4)];const end=tag(cx,o+SI(hg+8,44),hg,col,hg>22?2:1);cx=end+SI(8,20)}}
    if(sr()<.7)tag(seg0+SI(10,80),h-12,SI(7,10),'#1d1919',1)}
  for(let s=0;s<TW;s+=PIL){b.rect(s-1,o-2,14,3,'#b0a49c');for(let y=o;y<h;y++){for(let i=0;i<12;i++)b.set(s+i,y,shade(i<1?'#b2a69e':i>9?'#675d58':'#968a83',.95+sr()*.08))}}
  for(let i=0;i<TW;i++){b.set(i,o,'#c3b7ad');b.set(i,o+1,'#a99d95');b.set(i,o+2,'#a0948c');b.set(i,o+3,'#5f5550');b.set(i,o+4,'#776c66')}
  for(let k=0;k<4;k++){const cx=SI(0,TW),r=SI(7,13);for(let y=-r;y<=r+6;y++)for(let i=-r-4;i<=r+4;i++){const d=Math.hypot(i*.75,y<0?y:y*.5)+SR(-1.6,1.6);if(d<r&&o-r+y+6<o+3+(y>0?SI(0,10):0)){const l=(-i*.25-y)/r;b.set(cx+i,o-r+y+4,l>.55?'#62874a':l>.1?'#4a6b3d':l>-.4?'#34512f':'#243b23')}}}
  return b.canvas()})();
/* ---------- calçada e asfalto ---------- */
const GROUND=(()=>{const h=59,b=buf(TW,h),n=vnoise(TW,h,12);
  for(let i=0;i<TW;i++){for(let y=0;y<4;y++)b.set(i,y,shade(y===0?'#c4bbb3':'#a89f98',.95+sr()*.08));for(let y=4;y<9;y++)b.set(i,y,shade('#8a817b',1-(y-4)*.04+sr()*.05));b.set(i,9,'#1b1918');b.set(i,10,'#201e1e')}
  for(let i=0;i<TW;i+=24){b.rect(i,1,1,8,'#766d67')}
  for(let y=11;y<h;y++)for(let i=0;i<TW;i++){const v=n(i,y);let c=mix('#262425','#353233',v);const r=sr();if(r<.05)c='#403d3e';else if(r<.07)c='#1e1c1d';else if(r<.072)c='#5a5655';b.set(i,y,c)}
  for(let k=0;k<6;k++){const px0=SI(0,TW),py0=SI(14,42),pw=SI(16,40),ph=SI(5,12);for(let y=0;y<ph;y++)for(let i=0;i<pw;i++)b.set(px0+i,py0+y,shade('#252324',.95+sr()*.1));b.rect(px0,py0,pw,1,'#1b1a1a')}
  for(let k=0;k<12;k++){let cx=SI(0,TW),cy=SI(13,56);for(let s=0;s<SI(6,20);s++){b.set(cx,cy,'#1a1819');cx+=SI(0,1)?1:-1;cy+=SI(-1,1)}}
  for(let i=0;i<TW;i+=64)for(let j=0;j<32;j++)for(let y=0;y<2;y++)if(sr()<.8)b.set(i+j,48+y,shade('#9a9384',.85+sr()*.2));
  for(let k=0;k<2;k++){const mx=SI(0,TW),my=SI(20,34);for(let y=0;y<6;y++)for(let i=0;i<20;i++){if(((i-10)/10)**2+((y-3)/3)**2<1)b.set(mx+i,my+y,(i+y)%3?'#3d3935':'#2a2724')}}
  return b.canvas()})();
/* ---------- postes e fiação ---------- */
const POLE=(()=>{const h=216,b=buf(TW,h),P=[150,630],ax=[];
  for(const p of P){for(let y=30;y<214;y++){const w=4+Math.round((y-30)/184*2);for(let i=0;i<w;i++)b.set(p-Math.floor(w/2)+i,y,i===0?'#aca7a1':i===w-1?'#66615c':'#8d8882')}
    b.rect(p-16,40,33,3,'#55504d');b.rect(p-16,40,33,1,'#76716d');for(const q of [-14,-6,6,14])b.rect(p+q,38,2,2,'#e9e4dc');
    if(p===P[0]){b.rect(p+3,58,9,14,'#5b6066');b.rect(p+3,58,9,1,'#7d838a');b.rect(p+11,58,1,14,'#41454a')}
    b.line(p,60,p+10,52,'#3d3936');b.line(p+10,52,p+16,52,'#3d3936');b.rect(p+14,53,5,2,'#2a2624');b.rect(p+15,55,3,1,'#ffe2a6');
    ax.push(p)}
  for(let w=0;w<4;w++){const off=[-14,-6,6,14][w],sag=SI(9,15)+w;for(let s=0;s<P.length;s++){const a=P[s]+off,c=(s+1<P.length?P[s+1]:P[0]+TW)+off;let py=-1;
      for(let i=a;i<=c;i++){const t=(i-a)/(c-a),y=Math.round(39+sag*4*t*(1-t)+w*.5);if(py>=0&&Math.abs(y-py)>1)for(let yy=Math.min(y,py);yy<Math.max(y,py);yy++)b.set(i,yy,'#1d1919');b.set(i,y,'#1d1919');py=y}}}
  const sx=P[0]+160,t=(sx-(P[0]-6))/(480),sy=Math.round(39+13*4*t*(1-t))+1;b.line(sx,sy,sx-2,sy+7,'#1d1919');b.line(sx,sy,sx+3,sy+6,'#1d1919');
  b.rect(sx-4,sy+7,4,2,'#eeeae2');b.rect(sx-4,sy+9,4,1,'#c9c3b8');b.rect(sx+2,sy+6,4,2,'#eeeae2');b.rect(sx+2,sy+8,4,1,'#c9c3b8');b.set(sx-2,sy+7,'#e3211c');b.set(sx+4,sy+6,'#e3211c');
  for(let k=0;k<26;k++){const cx=P[1]+SR(-12,12),cy=SR(40,60);b.line(cx,cy,cx+SR(-6,6),cy+SR(-3,5),'#1d1919')}
  return b.canvas()})();
const layer=(img,f,y,ext=0)=>{const o=Math.floor((scroll*f+ext)%TW);x.drawImage(img,-o,y);x.drawImage(img,TW-o,y)};

/* ---------- obstáculos ---------- */
const OBS={};
OBS.cone=outline(mk(18,24,g=>{for(let r=0;r<18;r++){const w=3+Math.round(r*.5),l=9-Math.floor(w/2),band=(r>=5&&r<=7)||(r>=11&&r<=13);
  for(let i=0;i<w;i++){const t=i/w,c=band?(t<.3?'#ffffff':t<.65?'#ece6dc':'#b9b1a4'):(t<.28?'#ff9c50':t<.62?'#f26a1e':'#c4470f');g.fillStyle=c;g.fillRect(l+i,r+1,1,1)}}
  g.fillStyle='#e0601c';g.fillRect(1,19,16,1);g.fillStyle='#b8440f';g.fillRect(1,20,16,2);g.fillStyle='#8a320c';g.fillRect(1,22,16,1)}));
OBS.tambor=outline(mk(20,26,g=>{const cols=['#3f474e','#56616a','#717d87','#8794a0','#9aa7b2','#8794a0','#76828c','#626c75','#4f5961','#3f474e'];
  for(let i=0;i<18;i++)for(let y=3;y<25;y++){g.fillStyle=(y===8||y===17)?'#3a4248':(y===9||y===18)?'#a3b0ba':cols[Math.floor(i/18*cols.length)];g.fillRect(i+1,y,1,1)}
  for(let k=0;k<26;k++){g.fillStyle=k%3?'#8a4b2b':'#a35a32';g.fillRect(1+Math.floor(Math.random()*18),14+Math.floor(Math.random()*11),1,1)}
  g.fillStyle='#5a646c';g.fillRect(1,2,18,2);g.fillStyle='#a7b2bc';g.fillRect(2,1,16,1);g.fillStyle='#7d8890';g.fillRect(8,0,4,1);
  g.fillStyle='#d8261e';g.fillRect(4,11,3,1);g.fillRect(8,11,1,4);g.fillRect(10,12,4,1)}));
OBS.sacos=outline(mk(28,17,g=>{const E=[[9,10,8,6],[19,9,8,7],[14,13,6,3]];
  for(let y=0;y<17;y++)for(let i=0;i<28;i++){let best=null;for(const e of E){const dx=(i-e[0])/e[2],dy=(y-e[1])/e[3],d=dx*dx+dy*dy;if(d<1&&(!best||d<best.d))best={d,l:-dx*.6-dy}}
    if(best){g.fillStyle=best.l>.75?'#5e5b68':best.l>.3?'#383640':best.l>-.3?'#26242c':'#18161b';g.fillRect(i,y,1,1)}}
  g.fillStyle='#26242c';g.fillRect(8,2,2,3);g.fillRect(18,1,2,3);g.fillStyle='#383640';g.fillRect(7,1,1,1);g.fillRect(10,1,1,1);g.fillRect(17,0,1,1);g.fillRect(20,0,1,1)}));
OBS.cavalete=outline(mk(32,22,g=>{for(let i=0;i<30;i++)for(let y=0;y<6;y++){const red=Math.floor((i+y)/4)%2===0;g.fillStyle=y===0?(red?'#ff5a48':'#ffffff'):y===5?(red?'#a51a14':'#c4bcb0'):(red?'#d8261e':'#efe9df');g.fillRect(i+1,y+2,1,1)}
  g.strokeStyle='#3c3a3e';g.lineWidth=2;g.beginPath();g.moveTo(5,8);g.lineTo(3,21);g.moveTo(7,8);g.lineTo(9,21);g.moveTo(25,8);g.lineTo(23,21);g.moveTo(27,8);g.lineTo(29,21);g.stroke();
  g.fillStyle='#2a282b';g.fillRect(2,20,9,2);g.fillRect(22,20,9,2)}));
OBS.caixote=outline(mk(20,18,g=>{for(let y=0;y<16;y++)for(let i=0;i<18;i++){const slat=y%5,post=i<2||i>15;g.fillStyle=post?(i===0?'#b98551':'#8e5f34'):slat===4?'#3a2618':slat===0?'#dba86c':i>12?'#a06f3f':'#b88550';g.fillRect(i+1,y+1,1,1)}
  g.fillStyle='#4a3324';for(const y of [2,7,12]){g.fillRect(3,y+1,1,1);g.fillRect(14,y+1,1,1)}}));
const PP={g:'#8f949d',G:'#6c717a',w:'#5d626b',l:'#b4b8bf',n:'#4e8a73',p:'#7a5a8a',o:'#e8a83a',b:'#2a2628'};
const POMBO=[fromRows(["........ww......",".......www......","......wwww......",".....wwwgg......","..nn.ggggggggg..",".bonpgggglllgGG.","..nppgggggggGGGG","....GGggggGGG..."],PP),
  fromRows(["................","................","..nn............",".bonpgggwwwwgg..","..nppggwwwwwlgGG","....GGgggggggGGG","................","................"],PP),
  fromRows(["................","..nn............",".bonpggggggggg..","..nppggglllggGGG","....GGgwwwwggGG.",".......wwww.....","........ww......","................"],PP)];
const OB={cone:[16,22,OBS.cone],tambor:[18,24,OBS.tambor],sacos:[26,15,OBS.sacos],cavalete:[30,20,OBS.cavalete],caixote:[18,16,OBS.caixote],pombo:[16,8,null]};

/* ---------- skatista (boneco com articulações, pixelado na hora) ---------- */
const PW=96,PH=76,OX=46,OY=70,OL='#1a1210';
const PC=document.createElement('canvas');PC.width=PW;PC.height=PH;const pg=PC.getContext('2d',{willReadFrequently:true});
const QP=['#1a1210','#8a5636','#6b4027','#a8714a','#d9a43c','#a97a22','#f0c25e','#3c5a86','#2b4064','#5274a6','#d8261e','#9c1712','#f1ece4','#c8c0b4','#1f1d24','#3a3742','#eeeae2','#bdb6aa','#e3211c'].map(hex);
const add=(p,a,l)=>[p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l];
const seg=(a,b,w,c)=>{pg.strokeStyle=c;pg.lineWidth=w;pg.lineCap='round';pg.beginPath();pg.moveTo(OX+a[0],OY+a[1]);pg.lineTo(OX+b[0],OY+b[1]);pg.stroke()};
const dot=(p,r,c)=>{pg.fillStyle=c;pg.beginPath();pg.arc(OX+p[0],OY+p[1],r,0,7);pg.fill()};
function ik(h,f,l1,l2){const dx=f[0]-h[0],dy=f[1]-h[1],d=Math.min(Math.hypot(dx,dy),l1+l2-.01),base=Math.atan2(dy,dx),o=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*Math.max(d,.01)))));return add(h,base-o,l1)}
function leg(hip,foot,far){const k=ik(hip,foot,11,11),J=far?'#2b4064':'#3c5a86',S=far?'#bdb6aa':'#eeeae2',a=[foot[0]-3,foot[1]-1.5],b=[foot[0]+4,foot[1]-1.5];
  if(!far){seg(hip,k,7,OL);seg(k,foot,6.5,OL);seg(a,b,5,OL)}seg(hip,k,5,J);seg(k,[foot[0],foot[1]-2],4.4,J);seg(a,b,3,S);
  pg.fillStyle='#e3211c';pg.fillRect(Math.round(OX+foot[0]),Math.round(OY+foot[1]-2.5),2,1);if(!far){pg.fillStyle='#5274a6';pg.fillRect(Math.round(OX+(hip[0]+k[0])/2),Math.round(OY+(hip[1]+k[1])/2)-1,1,2)}}
function arm(sh,ua,fa,far){const el=add(sh,ua,7.5),hd=add(el,fa,7),Sk=far?'#6b4027':'#8a5636';
  if(!far){seg(sh,el,5.2,OL);seg(el,hd,4.8,OL)}seg(sh,el,3.2,Sk);seg(el,hd,3,Sk);seg(sh,add(sh,ua,3.5),5,far?'#a97a22':'#d9a43c');dot(hd,1.8,Sk)}
function puppet(P){pg.clearRect(0,0,PW,PH);const hip=P.hip,L=P.lean,up=[Math.sin(L),-Math.cos(L)],fr2=[Math.cos(L),Math.sin(L)],bk=[-fr2[0],-fr2[1]];
  const neck=[hip[0]+up[0]*14,hip[1]+up[1]*14],sh=[neck[0]-up[0]*1.5,neck[1]-up[1]*1.5],hd=add(neck,L-Math.PI/2+.15+(P.ht||0),6.6),mid=[(hip[0]+neck[0])/2,(hip[1]+neck[1])/2];
  arm(sh,P.ba[0],P.ba[1],true);leg(hip,P.bf,true);
  pg.save();pg.translate(OX+mid[0]+bk[0]*5.8,OY+mid[1]+bk[1]*5.8);pg.rotate(L);
  pg.fillStyle=OL;pg.fillRect(-4.6,-8.5,9.2,17);pg.fillStyle='#d8261e';pg.fillRect(-3.6,-7.5,7.2,15);pg.fillStyle='#9c1712';pg.fillRect(-3.6,-7.5,7.2,3);
  pg.fillStyle='#f1ece4';pg.fillRect(-3.6,-1.5,7.2,3);pg.fillRect(-3.6,5,7.2,2.5);pg.fillStyle='#c8c0b4';pg.fillRect(-3.6,1,7.2,.8);pg.restore();
  seg(hip,neck,11,OL);seg(hip,neck,9,'#d9a43c');seg([hip[0]+fr2[0]*3,hip[1]+fr2[1]*3],[neck[0]+fr2[0]*3,neck[1]+fr2[1]*3],1.6,'#f0c25e');
  seg([hip[0]+bk[0]*2.8,hip[1]+bk[1]*2.8],[neck[0]+bk[0]*2.8,neck[1]+bk[1]*2.8],2,'#a97a22');
  seg([neck[0]+bk[0]*2.5,neck[1]+bk[1]*2.5],[mid[0]+fr2[0]*2.2-up[0]*3,mid[1]+fr2[1]*2.2-up[1]*3],1.6,'#9c1712');
  dot(hd,5.6,OL);dot(hd,4.5,'#8a5636');dot([hd[0]-3.5,hd[1]+1.5],1.7,'#1a1210');
  pg.save();pg.translate(OX+hd[0],OY+hd[1]);pg.rotate(L*.6+(P.ht||0));pg.fillStyle='#1f1d24';pg.beginPath();pg.arc(0,-.5,4.8,Math.PI,0);pg.fill();pg.fillRect(1,-1.6,6.5,1.7);pg.fillStyle='#3a3742';pg.fillRect(-2,-4,3,1);pg.fillStyle='#f1ece4';pg.fillRect(-1,-3,1,1);pg.restore();
  pg.fillStyle=OL;pg.fillRect(Math.round(OX+hd[0]+2),Math.round(OY+hd[1]+.5),1,1);pg.fillStyle='#6b4027';pg.fillRect(Math.round(OX+hd[0]-1),Math.round(OY+hd[1]+.5),1,2);
  leg(hip,P.ff,false);arm(sh,P.fa[0],P.fa[1],false);
  const im=pg.getImageData(0,0,PW,PH),d=im.data;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<120){d[i+3]=0;continue}d[i+3]=255;let bi=0,bd=1e9;for(let k=0;k<QP.length;k++){const q=QP[k],e=(d[i]-q[0])**2+(d[i+1]-q[1])**2+(d[i+2]-q[2])**2;if(e<bd){bd=e;bi=k}}d[i]=QP[bi][0];d[i+1]=QP[bi][1];d[i+2]=QP[bi][2]}
  const a=new Uint8Array(PW*PH);for(let i=0;i<PW*PH;i++)a[i]=d[i*4+3]?1:0;
  for(let y=1;y<PH-1;y++)for(let i=1;i<PW-1;i++){const j=y*PW+i;if(!a[j]&&(a[j-1]||a[j+1]||a[j-PW]||a[j+PW])){d[j*4]=26;d[j*4+1]=18;d[j*4+2]=16;d[j*4+3]=255}}
  pg.putImageData(im,0,0)}
const FY=-8;
function pose(){const t=fr;
  if(dead)return{hip:[-1,-24],lean:-.3,bf:[-11,-16],ff:[9,-5],ba:[-2.3,-2.8],fa:[-.9,-.4],ht:-.2};
  if(!ground)return{hip:[-1,-25],lean:.12,bf:[-9,FY-1-(flipA>0&&flipA<.6?3:0)],ff:[8,FY-1-(flipA>0&&flipA<.6?3:0)],ba:[3.35,3.1],fa:[-.18,-.05]};
  if(duck)return{hip:[-4,-16],lean:.95,bf:[-9,FY],ff:[8,FY],ba:[1.0,.5],fa:[.85,.35],ht:.25};
  const cyc=t%170;if((st==='playing'||st==='menu')&&cyc<96){const p=(cyc%48)/48;let bf;
    if(p<.18){const q=p/.18;bf=[-9+q*3,FY+q*(FY*-1-1)]}else if(p<.62){const q=(p-.18)/.44;bf=[-6-q*11,-1]}else{const q=(p-.62)/.38;bf=[-17+q*8,-1+(FY+1)*q-6*Math.sin(Math.PI*q)]}
    const s=Math.sin(p*Math.PI*2);return{hip:[-2,-19+Math.abs(s)*.6],lean:.42,bf,ff:[6,FY],ba:[2.0-.55*s,1.6],fa:[1.05+.55*s,.7]}}
  const b=Math.sin(t/14)*.6;return{hip:[-1,-26+b],lean:.18,bf:[-9,FY],ff:[8,FY],ba:[1.95+b*.1,1.55],fa:[1.2-b*.1,.85]}}
function board(bx,by,a){const c=Math.cos(a*Math.PI*2);bx=Math.round(bx);by=Math.round(by);const r=(px,py,w,h,col)=>{x.fillStyle=col;x.fillRect(px,py,w,h)};
  if(Math.abs(c)<.3){r(bx-15,by+1,31,1,OL);r(bx-14,by+1,29,1,'#c9824a');return}
  if(c>0){r(bx-16,by-1,1,1,OL);r(bx+16,by-1,1,1,OL);r(bx-15,by-1,1,1,'#1c1a1c');r(bx+15,by-1,1,1,'#1c1a1c');r(bx-15,by,31,1,'#1c1a1c');r(bx-15,by+1,31,1,'#c9824a');
    for(let i=-14;i<15;i+=4)r(bx+i,by+2,2,1,'#d8261e');for(let i=-12;i<15;i+=4)r(bx+i,by+2,2,1,'#f1ece4');
    for(const q of [-11,7]){r(bx+q,by+3,5,1,'#8d8f96');r(bx+q+1,by+4,3,1,'#5c5e64');r(bx+q+1,by+4,3,3,'#efe3c2');r(bx+q+3,by+4,1,3,'#c9b98f')}}
  else{for(const q of [-11,7]){r(bx+q+1,by-3,3,3,'#efe3c2');r(bx+q,by-1,5,1,'#8d8f96')}r(bx-15,by,31,1,'#c9824a');for(let i=-15;i<16;i+=4)r(bx+i,by+1,2,1,'#d8261e');for(let i=-13;i<16;i+=4)r(bx+i,by+1,2,1,'#f1ece4')}}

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
function saveRec(m){const r=recs();r.push({m,d:new Date().toLocaleDateString('pt-BR')});r.sort((a,b)=>b.m-a.m);const t=r.slice(0,5);try{localStorage.setItem('snr-recordes',JSON.stringify(t))}catch(e){}return t}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad5=n=>String(Math.floor(n)).padStart(5,'0');
function listHTML(r,small){if(!r.length)return small?'<li><span>Nenhum rolê ainda.</span></li>':'<li class="vazio">Nenhum rolê ainda. Bora andar?</li>';
  return r.map((v,i)=>small?`<li><span>${i+1}. ${esc(v.m)} m</span><span>${esc(v.d)}</span></li>`:`<li><span>${i+1}º</span><span>${esc(v.m)} m</span><em>${esc(v.d)}</em></li>`).join('')}
function paintRecs(){const r=recs();best=r.length?+r[0].m||0:0;document.getElementById('lst').innerHTML=listHTML(r,false);document.getElementById('hR').textContent=pad5(best)}
paintRecs();

/* ---------- telas ---------- */
const ov=document.getElementById('ov'),hD=document.getElementById('hD'),bP=document.getElementById('bPausa');
function screen(s){prev=st==='rec'?prev:st;st=s;bP.textContent=s==='paused'?'Continuar':'Pausar';
  if(s==='playing'){ov.hidden=true;return}ov.hidden=false;
  if(s==='menu')ov.innerHTML='<div><p class="k">São Paulo, fim de tarde</p><h2>Partiu sessão?</h2><p>Pule cones, tambores, sacos de lixo, caixotes e cavaletes. Abaixe quando os pombos vierem. Quanto mais longe, mais rápido.</p><div class="bt"><button class="btn" data-a="play">Andar →</button><button class="btn sec" data-a="rec">Recordes</button></div></div>';
  if(s==='paused')ov.innerHTML='<div><h2>Pausado</h2><p>Respira e volta pro rolê.</p><div class="bt"><button class="btn" data-a="resume">Continuar →</button><button class="btn sec" data-a="play">Recomeçar</button></div></div>';
  if(s==='over'){const m=Math.floor(dist/MPX),nb=m>best;saveRec(m);paintRecs();
    ov.innerHTML=`<div><p class="k">Tomou um tombo</p><h2>${m} m</h2><p>${nb?'Novo recorde! Esse foi o seu melhor rolê.':'Seu recorde é '+best+' m. Dá pra ir mais longe.'}</p><div class="bt"><button class="btn" data-a="play">De novo →</button><button class="btn sec" data-a="rec">Recordes</button></div></div>`}
  if(s==='rec')ov.innerHTML=`<div><h2>Recordes</h2><ol>${listHTML(recs(),true)}</ol><div class="bt"><button class="btn sec" data-a="back">Voltar</button></div></div>`;
  const f=ov.querySelector('.btn');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})}
ov.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;au();const v=a.dataset.a;
  if(v==='play'){reset();screen('playing')}else if(v==='resume')screen('playing');else if(v==='rec')screen('rec');else if(v==='back')screen(prev==='rec'?'menu':prev)});
screen('menu');

/* ---------- controles ---------- */
const pJ=document.getElementById('pJ'),pD=document.getElementById('pD');
function jumpDown(){au();if(st==='menu'||st==='over'){reset();screen('playing');return}if(st!=='playing')return;holdJ=true;if(ground&&!duck){ground=false;vy=-5.2;holdT=0;flipA=0;snd('jump')}}
const jumpUp=()=>{holdJ=false};
function pause(){if(st==='playing')screen('paused');else if(st==='paused')screen('playing')}
function toggleMute(){mute=!mute;try{localStorage.setItem('snr-mute',mute?'1':'0')}catch(e){}somTxt()}
addEventListener('keydown',e=>{const k=e.key;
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
  const o={t,x:W+10,w:d[0],h:d[1],y:t==='pombo'?GY-47:GY-d[1]};ob.push(o);
  if(t!=='pombo'&&m>450&&Math.random()<.25)ob.push({t:'cone',x:W+16+o.w,w:16,h:22,y:GY-22});
  next=R(170,290)+spd*34}
function box(){if(ground&&duck)return{x:PX-8,y:GY-32,w:26,h:32};if(!ground)return{x:PX-9,y:GY+py-46,w:20,h:46};return{x:PX-8,y:GY-49,w:20,h:49}}
function die(){st='dead';shake=5;snd('hit');dead={x:PX,y:GY+py,vx:1.8,vy:-3.2,a:0,bx:PX,by:GY-7+py,bvx:4,bvy:-2.4,ba:0};
  for(let i=0;i<14;i++)parts.push({x:PX+R(-6,12),y:GY-2,vx:R(-1,3),vy:R(-2.6,-.6),l:R(18,34),c:i%2?'#c9b9a8':'#8d8079'})}
function dust(){for(let i=0;i<7;i++)parts.push({x:PX+R(-12,14),y:GY-1,vx:R(-2,-.4),vy:R(-1,-.2),l:R(10,20),c:'#9a8e84'})}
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
    d.bvy+=.28*k;d.bx+=d.bvx*k;d.by+=d.bvy*k;if(d.by<GY-7)d.ba+=.32*k;if(d.by>GY-7){d.by=GY-7;d.bvy*=-.35;d.bvx*=.9}
    if(st==='dead'&&deadT>55)screen('over')}
  for(const p of parts){p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.07*k;p.l-=k}parts=parts.filter(p=>p.l>0)}
function drawOb(o){const a=Math.round(o.x);if(o.t==='pombo'){const f=Math.floor(fr/5)%4;x.drawImage(POMBO[[0,1,2,1][f]],a-1,o.y-1);return}
  const s=OB[o.t][2];x.fillStyle='rgba(10,8,8,.35)';x.fillRect(a-1,GY,o.w+3,2);x.drawImage(s,a-1,o.y-1)}
function skater(){
  if(dead){const d=dead;x.save();x.translate(Math.round(d.bx),Math.round(d.by)+2);x.rotate(d.ba);board(0,-2,0);x.restore();
    puppet(pose());x.save();x.translate(Math.round(d.x),Math.round(d.y)-20);x.rotate(d.a);x.drawImage(PC,-OX,-OY+20);x.restore();return}
  const y0=GY+Math.round(py),hgt=-py;x.fillStyle='rgba(10,8,8,.4)';const sw=Math.max(10,30-hgt*.25);x.fillRect(Math.round(PX-sw/2),GY,Math.round(sw),2);
  board(PX,y0-7-(!ground&&flipA>0&&flipA<.6?2:0),ground?0:Math.min(flipA*1.6,1));puppet(pose());x.drawImage(PC,PX-OX,y0-OY);
  if(ground&&!duck){const sp=Math.floor(fr/3)%2;x.fillStyle='#8d7f73';x.fillRect(PX-10+sp,GY-2,1,1);x.fillRect(PX+8+sp,GY-2,1,1)}}
function draw(){x.save();if(shake>.2){x.translate(Math.round(R(-1,1)*shake),Math.round(R(-1,1)*shake));shake*=.86}
  x.drawImage(SKY,0,0);layer(CLOUD,.03,0,fr*.06);layer(FAR,.08,72);layer(MID,.18,96);layer(NEAR,.42,48);layer(WALLT,1,124);layer(GROUND,1,211);layer(POLE,1,0);
  for(const o of ob)drawOb(o);skater();for(const p of parts){x.fillStyle=p.c;x.globalAlpha=Math.min(1,p.l/14);x.fillRect(Math.round(p.x),Math.round(p.y),1,1)}x.globalAlpha=1;
  const v=x.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(20,10,30,.18)');v.addColorStop(.55,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=v;x.fillRect(0,0,W,H);x.restore()}
let last=performance.now();
function loop(t){const dt=Math.min(50,t-last);last=t;if(st!=='paused'&&st!=='rec')update(dt/16.667);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}
