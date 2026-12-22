/* 사옥 바깥 — 그림 건물에 서울의 지금 하늘을 입힘. 해의 방위로 어느 벽이 밝은지와 땅 그림자가 정해지고,
   밤에는 실제로 일하는 부서의 창만 켜짐. 구름·새·눈은 장식 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanFacade=api;})(globalThis,function(root){
'use strict';
// 층과 방. 윗줄부터 5층·4층·3층·1~2층. 건물 그림의 창 줄 번호를 같이 적음
const FLOORS=[['5F',['roof','boss','fund'],0],['4F',['risk','research','tech'],1],['3F',['find','trade','review'],2],['2F',['it','sec'],3],['1F',['meet','lounge'],4]];
const EXTRA={roof:['루프 테라스','쉬는 곳'],lounge:['라운지','카페와 휴게실'],meet:['회의실','회의와 보고']};
// 건물 그림에서 잰 자리: 앞 두 벽의 모서리와 창 줄 높이
const X0=318,X1=799,X2=1280,SL=.4845,ROW=[312,435,560,687,811],FOOT=[[318,915],[799,1151],[1280,915],[799,679]],GROUND=[[16,946],[799,560],[1582,946],[799,1330]],ROOFL=[[318,252],[799,485],[1280,252],[799,21]];
const wall=(side,a,b,y0,y1)=>{const f=side?x=>[X2-(x-X0),0]:x=>[x,0],y=x=>(x-X0)*SL;return [[f(a)[0],y0+y(a)],[f(b)[0],y0+y(b)],[f(b)[0],y1+y(b)],[f(a)[0],y1+y(a)]];};
// 부서 하나가 쓰는 창: 왼쪽 벽 한 칸과 오른쪽 벽 한 칸
const panes=id=>{for(const [,ids,row] of FLOORS){const i=ids.indexOf(id);if(i<0)continue;const w=(X1-X0)/3,k=row===0?Math.max(0,i-1)*1.5:i,n=row===0?1.5:1,out=[];for(const s of [0,1])out.push(wall(s,X0+w*k,X0+w*(k+n),ROW[row]-14,ROW[row]+(row===4?78:62)));return row===0&&i===0?[]:out;}return [];};
// 볼록 껍질: 건물 바닥과 옮긴 바닥을 이어 그림자 모양을 얻음
function hull(p){p=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const r=[];for(const x of q){while(r.length>1&&c(r.at(-2),r.at(-1),x)<=0)r.pop();r.push(x);}r.pop();return r;};return [...h(p),...h([...p].reverse())];}
// 왼쪽 앞벽은 남동쪽, 오른쪽 앞벽은 남서쪽을 봄
function face(L){const r=Math.PI/180,n=a=>Math.max(0,Math.cos((L.az-a)*r))*Math.cos(Math.max(0,L.el)*r*.75);return L.el>0?[n(135),n(225)]:[0,0];}
function shade(L){if(L.el<=.5)return null;const r=Math.PI/180,len=Math.min(2.4,1.13/Math.tan(L.el*r)),a=Math.cos((L.az-135)*r)*len,b=Math.cos((L.az-225)*r)*len,dx=-(a*-481+b*481),dy=-(a*236+b*236);return hull([...FOOT,...FOOT.map(([x,y])=>[x+dx,y+dy])]);}
function create(host,get){const A=root.PartisanArt,cv=document.createElement('canvas'),g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');cv.setAttribute('aria-hidden','true');host.replaceChildren(cv);let last=0,house=null,key='',seen=true,on=false;
 const path=(q,p)=>{q.beginPath();p.forEach((c,i)=>i?q.lineTo(...c):q.moveTo(...c));q.closePath();},fill=(q,p,c)=>{path(q,p);q.fillStyle=c;q.fill();},rgb=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`;
 // 빛을 입힌 건물. 1분마다 또는 일하는 부서가 바뀔 때만 다시 그림
 function build(L,o){const pic=A.pic('hq.webp'),lit=A.pic('hq_lit.webp');if(!pic||!lit)return null;const k=[Math.round(L.ms/6e4),o.working.join(),o.meeting].join('|');if(k===key&&house)return house;key=k;const {w,h}=A.info().building,c=A.sheet(w,h+110),q=c.getContext('2d');q.translate(0,110);q.drawImage(pic,0,0,w,h);
  q.globalCompositeOperation='source-atop';
  const s=shade(L);if(s){q.save();path(q,GROUND);q.clip();path(q,[...FOOT.slice(0,3),[1280,252],[799,21],[318,252]]);q.rect(0,-110,w,h+110);q.clip('evenodd');q.globalCompositeOperation='source-atop';q.filter='blur(2px)';fill(q,s,`rgba(74,52,86,${.34*L.power})`);q.restore();}
  const f=face(L),W=[[[318,252],[799,485],[799,1151],[318,915]],[[799,485],[1280,252],[1280,915],[799,1151]]];q.globalCompositeOperation='source-atop';
  // 그림은 왼쪽이 밝게 그려져 있어, 먼저 오른쪽을 비슷하게 맞춘 뒤 해가 드는 만큼만 남김
  q.save();q.globalCompositeOperation='soft-light';path(q,W[1]);q.clip();q.fillStyle=`rgba(255,240,215,${.62*f[1]*L.power})`;q.fillRect(0,0,w,h);q.restore();
  W.forEach((p,i)=>{const d=(1-f[i])*(i?.16:.34)*Math.min(1,L.power+.3);fill(q,p,`rgba(92,66,104,${d})`);if(f[i]>.1){q.save();q.globalCompositeOperation='soft-light';fill(q,p,rgb(L.beam,.5*f[i]*L.power));q.restore();}});
  q.globalCompositeOperation='multiply';q.fillStyle=rgb(L.tint.map(v=>v*(1-.42*L.night)));q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-in';q.drawImage(pic,0,0,w,h);q.globalCompositeOperation='source-over';
  // 창: 낮에는 하늘이 비치고, 밤에는 일하는 부서만 불이 켜짐
  const glass=A.sheet(w,h),t=glass.getContext('2d');t.drawImage(lit,0,0,w,h);t.globalCompositeOperation='source-in';const G=t.createLinearGradient(0,250,0,1000);G.addColorStop(0,A.css(L.top));G.addColorStop(1,A.css(L.low));t.fillStyle=G;t.fillRect(0,0,w,h);q.globalAlpha=.3+.25*Math.max(0,1-Math.abs(L.el)/9);q.drawImage(glass,0,0);q.globalAlpha=1;
  if(L.night>.02){const ids=[...o.working,...(o.meeting?['meet']:[])];q.save();q.globalAlpha=L.night;q.save();q.beginPath();for(const id of ids)for(const p of panes(id)){q.moveTo(...p[0]);p.slice(1).forEach(x=>q.lineTo(...x));q.closePath();}
    // 현관은 늘 켜 둠
    q.rect(505,890,125,150);q.clip();q.drawImage(lit,0,0,w,h);q.globalCompositeOperation='lighter';q.globalAlpha=.55*L.night;q.filter='blur(9px)';q.drawImage(lit,0,0,w,h);q.restore();
    q.globalCompositeOperation='lighter';const pool=(x,y,r,a,sy=.5)=>{q.save();q.translate(x,y);q.scale(1,sy);const l=q.createRadialGradient(0,0,0,0,0,r);l.addColorStop(0,`rgba(255,190,104,${a})`);l.addColorStop(1,'rgba(255,190,104,0)');q.fillStyle=l;q.fillRect(-r,-r,2*r,2*r);q.restore();};pool(540,1060,190,.5);pool(310,1010,120,.28,.8);q.restore();}
  sign(q,L);return house=c;}
 function sign(q,L){const write=(x,y,size,w,c,glow)=>{q.save();q.transform(1,SL,0,1,x,y);q.font=`${size}px Chewy,Jua,sans-serif`;q.textBaseline='alphabetic';if(glow){q.shadowColor='rgba(255,176,92,.95)';q.shadowBlur=24;}q.fillStyle=c;const m=q.measureText('PARTISANS').width;q.scale(w/m,1);q.fillText('PARTISANS',0,0);q.restore();};
  // 옥상 난간 위에 세운 글자와 앞뜰 간판
  q.strokeStyle=L.night>.5?'#3a2030':'#6b2427';q.lineWidth=5;for(const x of [352,452,552,652,748]){q.beginPath();q.moveTo(x,252+(x-318)*SL+2);q.lineTo(x,252+(x-318)*SL-24);q.stroke();}
  const n=L.night;write(341,252+26*SL-17,96,425,'#4a181b');write(337,252+22*SL-20,96,425,n>.35?'#ffe2a6':'#c8453f',n>.35);
  write(277,986,27,64,n>.35?'#ffe2a6':'#f6e7cf',n>.35);}
 const CL=[[.1,.2,1.2,90],[.72,.13,1,130],[.42,.08,.7,160],[.9,.32,.8,110]];
 function draw(t){const L=A.light(),o=get(),W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W||!H)return;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);}
  g.setTransform(d,0,0,d,0,0);const S=g.createLinearGradient(0,0,0,H);S.addColorStop(0,A.css(L.top));S.addColorStop(.75,A.css(L.low));g.fillStyle=S;g.fillRect(0,0,W,H);
  if(L.night>.05){g.fillStyle='#fff4d6';for(let i=0;i<90;i++){g.globalAlpha=L.night*(.35+.45*Math.abs(Math.sin(t*.6+i*2.3)));const r=.6+(i%4)*.35;g.beginPath();g.arc((i*197.3)%W,((i*83.7)%100)/100*H*.62,r,0,7);g.fill();}g.globalAlpha=1;}
  // 해는 동쪽(왼쪽)에서 떠 서쪽(오른쪽)으로 짐. 달은 해의 반대편
  const at=(az,el)=>[W*(.5+(az-180)/190*.5),H*(.66-Math.max(-6,el)/62*.58)];
  {const [x,y]=at(L.az,L.el),R=Math.min(W,H)*.045;if(L.el>-4){const l=g.createRadialGradient(x,y,R*.4,x,y,R*7);l.addColorStop(0,rgb(L.beam,.55));l.addColorStop(1,rgb(L.beam,0));g.fillStyle=l;g.fillRect(x-R*7,y-R*7,R*14,R*14);g.fillStyle=rgb(L.beam);g.beginPath();g.arc(x,y,R,0,7);g.fill();}
   if(L.night>.1){const az=(L.az+180)%360,m=at(az>300?60:az<60?80:az,Math.min(38,Math.max(20,-L.el))),r=R*.8;g.globalAlpha=L.night;const l=g.createRadialGradient(m[0],m[1],r,m[0],m[1],r*4);l.addColorStop(0,'rgba(255,240,200,.3)');l.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=l;g.fillRect(m[0]-r*4,m[1]-r*4,r*8,r*8);g.fillStyle='#fdeec6';g.beginPath();g.arc(m[0],m[1],r,0,7);g.fill();g.globalAlpha=1;}}
  const cloud=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=rgb([255,255,255].map((v,i)=>A.lerp(A.lerp(L.low[i],v,.72),[62,66,98][i],L.night)),.9);for(const [a,b,r] of [[0,0,26],[30,-14,34],[68,-6,30],[96,4,20]]){g.beginPath();g.arc(a,b,r,0,7);g.fill();}g.beginPath();g.roundRect(-24,0,138,25,12);g.fill();g.restore();};for(const [x,y,s,v] of CL)cloud(((x+t/v/6)%1.3-.15)*W,H*y,s*Math.max(.55,Math.min(1.1,W/1500)));
  if(L.night<.3&&!still.matches){g.strokeStyle=A.INK;g.lineWidth=2;const x=((t/46)%1.4-.2)*W,y=H*(.24-.05*Math.sin(t*.2));for(const [a,b] of [[0,0],[26,12],[-22,15]]){const u=4+3*Math.sin(t*7+a);g.beginPath();g.moveTo(x+a-8,y+b-u);g.quadraticCurveTo(x+a-3,y+b-3,x+a,y+b);g.quadraticCurveTo(x+a+3,y+b-3,x+a+8,y+b-u);g.stroke();}}
  const c=build(L,o);if(c){const k=Math.min(H*.97/c.height,W*1.04/c.width),w=c.width*k,h=c.height*k;g.imageSmoothingQuality='high';g.drawImage(c,(W-w)/2,(H-h)/2,w,h);}
  if([12,1,2].includes(o.month)&&!still.matches){g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<46;i++){const v=22+(i%5)*9,y=(i*71+t*v)%(H+20)-10,x=(i*137+Math.sin(t*.7+i)*22)%W;g.beginPath();g.arc(x,y,1.3+(i%3)*.8,0,7);g.fill();}}
  cv.dataset.sun=`${Math.round(L.el)},${Math.round(L.az)}`;cv.dataset.lit=L.night>.02?[...o.working,...(o.meeting?['meet']:[])].join():'';}
 function loop(n){on=false;if(!cv.isConnected||!cv.clientWidth||document.hidden)return;if(n-last>48){last=n;draw(performance.now()/1e3);}if(!still.matches||!house)start();}
 const start=()=>{if(!on){on=true;requestAnimationFrame(loop);}};document.addEventListener('visibilitychange',start);
 return {wake(){start();if(still.matches)draw(0);}};}
return {FLOORS,EXTRA,panes,face,shade,create};
});
