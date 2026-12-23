/* 사옥 바깥 — 그림 건물에 서울의 지금 하늘을 입힘. 해의 방위로 어느 벽이 밝은지가 정해지고,
   밤에는 실제로 사람이 일하는 구역의 창만 켜짐. 구름·새·눈은 장식 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanFacade=api;})(globalThis,function(root){
'use strict';
// 건물 그림(1550x1190)에서 잰 창 자리. 층 화면의 구역마다 밖에서 보이는 구멍 벽이나 유리
const PANES={'3-big':[[[112,340],[336,440],[336,528],[112,430]]],'3-small':[[[464,512],[676,512],[676,650],[464,650]]],'3-live':[[[916,440],[1240,440],[1240,540],[916,540]]],'2-big':[[[112,518],[336,620],[336,708],[112,606]]],'2-study':[[[464,696],[676,696],[676,836],[464,836]]],'2-meet':[[[916,626],[1240,626],[1240,726],[916,726]]],'1-hall':[[[280,770],[470,860],[470,945],[280,850]]],'1-kitchen':[[[970,820],[1145,820],[1145,920],[970,920]]],'1-rooms':[[[1236,820],[1340,820],[1340,900],[1236,900]]]};
const panes=id=>PANES[id]||[],LEFT=[[[108,220],[472,380],[472,880],[108,692]],[[457,440],[508,490],[508,938],[457,862]]],RIGHT=[[[508,490],[682,462],[682,902],[508,938]],[[663,365],[918,322],[918,806],[975,890],[640,1010],[682,902],[682,462]],[[940,340],[1335,340],[1335,826],[940,826]]],SIGN=[[530,868],[668,868],[668,932],[530,932]];
// 평면도 기준으로 왼쪽 앞벽은 남쪽, 오른쪽 앞벽은 동쪽을 봄
function face(L){const r=Math.PI/180,n=a=>Math.max(0,Math.cos((L.az-a)*r))*Math.cos(Math.max(0,L.el)*r*.75);return L.el>0?[n(180),n(90)]:[0,0];}
function create(host,get){const A=root.PartisanArt,cv=document.createElement('canvas'),g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');cv.setAttribute('aria-hidden','true');host.replaceChildren(cv);let last=0,house=null,key='',seen=true,on=false;
 const path=(q,p)=>{q.beginPath();p.forEach((c,i)=>i?q.lineTo(...c):q.moveTo(...c));q.closePath();},fill=(q,p,c)=>{path(q,p);q.fillStyle=c;q.fill();},rgb=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`;
 // 빛을 입힌 건물. 1분마다 또는 일하는 구역이 바뀔 때만 다시 그림
 // s: 그림 한 점이 화면에서 차지하는 점 수. 보이는 크기 그대로 그려 두고 옮기기만 함
 function build(L,o,s){const pic=A.fine('house.webp',s),lit=A.pic('house_lit.webp');if(!pic||!lit)return null;const k=[Math.round(L.ms/6e4),o.working.join(),o.meeting,s,pic.width].join('|');if(k===key&&house)return house;key=k;const w=1550,h=1190,c=A.sheet(w*s,h*s),q=c.getContext('2d');q.scale(s,s);q.imageSmoothingQuality='high';q.drawImage(pic,0,0,w,h);
  q.globalCompositeOperation='source-atop';
  const f=face(L);[LEFT,RIGHT].forEach((group,i)=>{for(const p of group){fill(q,p,`rgba(92,66,104,${(1-f[i])*.26*Math.min(1,L.power+.3)})`);if(f[i]>.1){q.save();q.globalCompositeOperation='soft-light';fill(q,p,rgb(L.beam,.55*f[i]*L.power));q.restore();}}});
  q.globalCompositeOperation='multiply';q.fillStyle=rgb(L.tint.map(v=>v*(1-.42*L.night)));q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-in';q.drawImage(pic,0,0,w,h);q.globalCompositeOperation='source-over';
  // 창: 낮에는 하늘이 비치고, 밤에는 사람이 일하는 구역만 불이 켜짐
  const glass=A.sheet(w*s,h*s),t=glass.getContext('2d');t.scale(s,s);t.drawImage(lit,0,0,w,h);t.globalCompositeOperation='source-in';const G=t.createLinearGradient(0,340,0,950);G.addColorStop(0,A.css(L.top));G.addColorStop(1,A.css(L.low));t.fillStyle=G;t.fillRect(0,0,w,h);q.globalAlpha=.3+.25*Math.max(0,1-Math.abs(L.el)/9);q.drawImage(glass,0,0,w,h);q.globalAlpha=1;
  if(L.night>.02){const ids=[...o.working,...(o.meeting?['2-meet']:[])];q.save();q.globalAlpha=L.night;q.save();q.beginPath();for(const id of ids)for(const p of panes(id)){q.moveTo(...p[0]);p.slice(1).forEach(x=>q.lineTo(...x));q.closePath();}
    // 이름 간판은 늘 켜 둠
    q.moveTo(...SIGN[0]);SIGN.slice(1).forEach(x=>q.lineTo(...x));q.closePath();q.clip();q.drawImage(lit,0,0,w,h);q.globalCompositeOperation='lighter';q.globalAlpha=.55*L.night;q.filter=`blur(${9*s}px)`;q.drawImage(lit,0,0,w,h);q.restore();
    q.globalCompositeOperation='lighter';const pool=(x,y,r,a,sy=.5)=>{q.save();q.translate(x,y);q.scale(1,sy);const l=q.createRadialGradient(0,0,0,0,0,r);l.addColorStop(0,`rgba(255,190,104,${a})`);l.addColorStop(1,'rgba(255,190,104,0)');q.fillStyle=l;q.fillRect(-r,-r,2*r,2*r);q.restore();};pool(560,1010,210,.32);if(ids.some(x=>x[0]==='1'))pool(330,900,230,.4);q.restore();}
  return house=c;}
 const CL=[[.1,.2,1.2,90],[.72,.13,1,130],[.42,.08,.7,160],[.9,.32,.8,110]];
 function draw(t){const L=A.light(),o=get(),W=cv.clientWidth,H=cv.clientHeight,d=A.ratio(W);if(!W||!H)return;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);}
  g.setTransform(d,0,0,d,0,0);const S=g.createLinearGradient(0,0,0,H);S.addColorStop(0,A.css(L.top));S.addColorStop(.75,A.css(L.low));g.fillStyle=S;g.fillRect(0,0,W,H);
  if(L.night>.05){g.fillStyle='#fff4d6';for(let i=0;i<90;i++){g.globalAlpha=L.night*(.35+.45*Math.abs(Math.sin(t*.6+i*2.3)));const r=.6+(i%4)*.35;g.beginPath();g.arc((i*197.3)%W,((i*83.7)%100)/100*H*.62,r,0,7);g.fill();}g.globalAlpha=1;}
  // 해는 동쪽(왼쪽)에서 떠 서쪽(오른쪽)으로 짐. 달은 해의 반대편
  const at=(az,el)=>[W*(.5+(az-180)/190*.5),H*(.66-Math.max(-6,el)/62*.58)];
  {const [x,y]=at(L.az,L.el),R=Math.min(W,H)*.045;if(L.el>-4){const l=g.createRadialGradient(x,y,R*.4,x,y,R*7);l.addColorStop(0,rgb(L.beam,.55));l.addColorStop(1,rgb(L.beam,0));g.fillStyle=l;g.fillRect(x-R*7,y-R*7,R*14,R*14);g.fillStyle=rgb(L.beam);g.beginPath();g.arc(x,y,R,0,7);g.fill();}
   if(L.night>.1){const az=(L.az+180)%360,m=at(az>300?60:az<60?80:az,Math.min(38,Math.max(20,-L.el))),r=R*.8;g.globalAlpha=L.night;const l=g.createRadialGradient(m[0],m[1],r,m[0],m[1],r*4);l.addColorStop(0,'rgba(255,240,200,.3)');l.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=l;g.fillRect(m[0]-r*4,m[1]-r*4,r*8,r*8);g.fillStyle='#fdeec6';g.beginPath();g.arc(m[0],m[1],r,0,7);g.fill();g.globalAlpha=1;}}
  const cloud=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=rgb([255,255,255].map((v,i)=>A.lerp(A.lerp(L.low[i],v,.72),[62,66,98][i],L.night)),.9);for(const [a,b,r] of [[0,0,26],[30,-14,34],[68,-6,30],[96,4,20]]){g.beginPath();g.arc(a,b,r,0,7);g.fill();}g.beginPath();g.roundRect(-24,0,138,25,12);g.fill();g.restore();};for(const [x,y,s,v] of CL)cloud(((x+t/v/6)%1.3-.15)*W,H*y,s*Math.max(.55,Math.min(1.1,W/1500)));
  if(L.night<.3&&!still.matches){g.strokeStyle=A.INK;g.lineWidth=2;const x=((t/46)%1.4-.2)*W,y=H*(.24-.05*Math.sin(t*.2));for(const [a,b] of [[0,0],[26,12],[-22,15]]){const u=4+3*Math.sin(t*7+a);g.beginPath();g.moveTo(x+a-8,y+b-u);g.quadraticCurveTo(x+a-3,y+b-3,x+a,y+b);g.quadraticCurveTo(x+a+3,y+b-3,x+a+8,y+b-u);g.stroke();}}
  const k=Math.min(H*.93/1190,W*.97/1550),c=build(L,o,Math.round(k*d*1e3)/1e3);if(c){const w=1550*k,h=1190*k;g.imageSmoothingQuality='high';g.drawImage(c,(W-w)/2,(H-h)/2,w,h);}
  if([12,1,2].includes(o.month)&&!still.matches){g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<46;i++){const v=22+(i%5)*9,y=(i*71+t*v)%(H+20)-10,x=(i*137+Math.sin(t*.7+i)*22)%W;g.beginPath();g.arc(x,y,1.3+(i%3)*.8,0,7);g.fill();}}
  cv.dataset.sun=`${Math.round(L.el)},${Math.round(L.az)}`;cv.dataset.lit=L.night>.02?[...o.working,...(o.meeting?['2-meet']:[])].join():'';}
 function loop(n){on=false;if(!cv.isConnected||!cv.clientWidth||document.hidden)return;if(n-last>48){last=n;draw(performance.now()/1e3);}if(!still.matches||!house)start();}
 const start=()=>{if(!on){on=true;requestAnimationFrame(loop);}};document.addEventListener('visibilitychange',start);
 return {wake(){start();if(still.matches)draw(0);}};}
return {PANES,panes,face,create};
});
