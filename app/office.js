/* 직원 사무실 — 직원이 실제로 하는 일만 움직임으로 보여 줌. 회의면 회의 탁자, 나머지는 모두 제자리.
   화면에 안 보이면 멈춤 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanOffice=api;})(globalThis,function(){
'use strict';
const H=88,TOP=12,WALL=30,IDS=['hunt','chart','flow','risk','lead'],ALL=[...IDS,'sec'];
// 자리 배치 (도트 단위). 좁은 화면도 같은 배치를 좁혀 씀
function layout(W){const step=Math.max(19,Math.min(46,W*.54/5)),x0=Math.max(11,step*.6),table=Math.round(Math.max(x0+step*4+36,W*.72)),right=Math.round(W-Math.max(15,W*.06));
 const desk={},seat={},wait={};IDS.forEach((id,i)=>{desk[id]={x:Math.round(x0+step*i),y:54};});
 const s=Math.min(17,Math.max(13,W*.04));seat.chart={x:table-s,y:51};seat.lead={x:table,y:51};seat.flow={x:table+s,y:51};seat.hunt={x:table-s*.6,y:76};seat.risk={x:table+s*.6,y:76};
 seat.sec={x:Math.round(table+s*1.8),y:76};
 ALL.forEach(id=>{wait[id]=k=>({x:right-20-k*14,y:80});});
 desk.sec={x:right,y:54};
 return {W,desk,seat,wait,table,board:{x:Math.round(x0+step*4),y:42}};}
// 비서실장이 연 회의(crew)는 다른 부서도 모두 내려와 뒤에 섬
// 지금 상태 → 직원마다 있을 곳과 말풍선. st: {meeting:{busy:[],said:{}}|null, phase:''|'scan'|'grade', waiting:{id:n}}
function plan(st){const out={};for(const id of ALL){const m=st.meeting;
  if((!m||id==='sec')&&st.talk?.id===id)out[id]={at:'desk',bubble:st.talk.busy?'work':'',work:!!st.talk.busy};
  else if(m&&(id!=='sec'||m.sec))out[id]={at:'seat',bubble:m.busy.includes(id)?'work':id in m.said?m.said[id]||'none':'',work:m.busy.includes(id)};
  else if(st.phase==='scan'&&id==='hunt')out[id]={at:'desk',bubble:'work',work:true};
  else if(st.waiting?.[id])out[id]={at:'desk',bubble:'ask',work:false};
  else{const w=!!st.working?.includes(id);out[id]={at:'desk',bubble:w?'work':'',work:w};}}
 st.meeting?.crew?.forEach((id,i)=>{out[id]={at:'stand',slot:i,bubble:'',work:false,plain:true};});if(st.meeting?.crew)out.chief={at:'stand',slot:6,bubble:'',work:false};return out;}
const COLOR={찬성:'#e0484f',반대:'#4a86e8',중립:'#8b8b8b',none:'#555'};
// ── 흰 사무실 그리기. b(x,y,가로,세로,색)는 도트 상자
const BOARD={boss:b=>{for(let r=0;r<2;r++)for(let c=0;c<3;c++){b(1+c*10,2+r*9,9,8,'#2b343a');b(2+c*10,4+r*9+(c+r)%3,7,1,['#3fbf8f','#e0b040','#7f8a90'][(c+r)%3]);b(2+c*10,8+r*9,4+c,1,'#5d666d');}},find:b=>{b(3,4,24,2,'#3fbf8f');b(3,9,17,1,'#7f8a90');b(3,12,21,1,'#7f8a90');b(3,15,13,1,'#7f8a90');},tech:b=>[[3,11,5],[7,8,6],[11,10,4],[15,6,6],[19,8,4],[23,3,8],[27,4,5]].forEach(([x,y,l],i)=>b(x,y,2,l,i%3===1?'#4a86e8':'#e0484f')),research:b=>{b(3,3,10,8,'#7f8a90');for(let i=0;i<4;i++)b(15,3+i*3,14,1,'#aab4ba');b(3,14,26,1,'#aab4ba');},
 fund:b=>[[4,6,'#c8a24a'],[10,10,'#c8a24a'],[16,8,'#c8a24a'],[22,14,'#e0484f']].forEach(([x,h,c])=>b(x,18-h,4,h,c)),risk:b=>{for(let i=0;i<6;i++)b(15-i,3+i*2,2+i*2,2,'#e0484f');b(15,7,2,4,'#fff');b(15,12,2,1,'#fff');},trade:b=>{for(let i=0;i<3;i++){b(3,3+i*3,8+i*5,2,'#4a86e8');b(3,12+i*3,20-i*5,2,'#e0484f');}},
 review:b=>{for(let i=0;i<3;i++){b(4,4+i*5,3,3,'#3fbf8f');b(10,5+i*5,[18,13,16][i],1,'#aab4ba');}},it:b=>{for(const [x,c] of [[4,'#4a86e8'],[18,'#3fbf8f']])for(let i=0;i<4;i++)b(x,4+i*4,[10,7,9,5][x>9?3-i:i],2,c);},sec:b=>{b(3,3,26,3,'#e0484f');for(let r=0;r<3;r++)for(let c=0;c<6;c++)b(4+c*4,8+r*4,2,2,'#aab4ba');}};
// 방마다 다른 인테리어(2026-12-22 사용자가 고른 사진 8장의 분위기)
// wall 벽 panel 벽 무늬 ceil 천장 모양 floor 바닥 desk 상판·앞면·다리 chair 의자 frame 창틀 view 창밖 shelf 책장 table 회의 탁자 rug 깔개 hang 조명
const STYLE={
 find:{wall:'#f2f0eb',ceil:['beam','#a9a59d','#8f8b83'],floor:['#cfd2d3','#c3c7c9',''],desk:['#c89a62','#2f4ea8','#23262a'],chair:'#24272b',frame:'#ffffff',view:'city',shelf:['#2742a0','#1d3280'],table:['#cf9f66','#a87a45','#22262a'],rug:'#e9e4d8',sofa:'#22252a',hang:'spot',tree:1},
 tech:{wall:'#f7f5f0',ceil:['flat','#fbfaf6','#dedad0'],floor:['#c9b397','#bfa889',''],desk:['#fbf8f0','#d8b98a','#8d9094'],chair:'#8f979c',frame:'#d9d5cb',view:'long',shelf:['#d9d9d5','#b9bab7'],table:['#fbf8f0','#d8b98a','#8d9094'],rug:'',sofa:'#8b8f8c',hang:'bar'},
 research:{wall:'#dedad1',ceil:['wood','#8a5a35','#6f4628'],floor:['#7f8280','#767977',''],desk:['#8a5231','#5b3520','#1d1f21'],chair:'#7a3a24',frame:'#1d1f21',view:'blind',shelf:['#7a4a2e','#5b3520'],table:['#8a5231','#5b3520','#1d1f21'],rug:'',sofa:'#26282a',hang:'lamp',column:1,tree:1},
 fund:{wall:'#d8bd98',panel:'#c7a87f',ceil:['flat','#eadfce','#f7e3b8'],floor:['#b9aa99','#ad9d8b',''],desk:['#6b4630','#1c1c1d','#1c1c1d'],chair:'#8d7b69',frame:'#3b3f42',view:'skyline',shelf:['#a77f55','#2a2320'],table:['#e4e1dc','#bcb7af','#1f1f20'],rug:'#8f8172',sofa:'#c9b59c',hang:'strip',tree:1},
 risk:{wall:'#a49f95',panel:'#969187',dots:1,ceil:['light','#fff6e2','#33291f'],floor:['#8d8579','#857d71',''],desk:['#6d3a22','#53291a','#2a1a12'],chair:'#33302d',frame:'#1f1c1a',view:'dark',shelf:['#6d3a22','#4a2516'],table:['#6d3a22','#53291a','#3a1f14'],rug:'',sofa:'#33302d',hang:'dome'},
 trade:{wall:'#e9e2d7',panel:'#ddd3c4',ceil:['beam','#efeae2','#d8d0c3'],floor:['#c3b8a9','#b9ad9d',''],desk:['#fbfaf8','#d9d3c9','#efece6'],chair:'#c9743a',frame:'#2c2a28',view:'city',shelf:['#efeae2','#cbc3b6'],table:['#fbfaf8','#d9d3c9','#e4dfd6'],rug:'#b6aa99',sofa:'#c9743a',hang:'pendant',felt:1},
 review:{wall:'#8f8a81',panel:'#847f76',ceil:['light','#fff8e8','#3a2116'],floor:['#a09c94','#96928a','#4d2c1b'],desk:['#5b301c','#2f2522','#2f2522'],chair:'#262322',frame:'#2f2a27',view:'glow',shelf:['#5b301c','#3a1d10'],table:['#5b301c','#2f2522','#2f2522'],rug:'',sofa:'#262322',hang:''},
 boss:{wall:'#c9a67c',panel:'#b8936a',ceil:['flat','#f1e6d6','#f7e3b8'],floor:['#a89684','#9d8b79',''],desk:['#5b3420','#1c1c1d','#1c1c1d'],chair:'#8a4a2c',frame:'#3b3f42',view:'skyline',shelf:['#7a4a2e','#2a2320'],table:['#e9e5de','#bcb7af','#1f1f20'],rug:'#7d2b30',sofa:'#d8c3a4',hang:'strip',tree:1},
 sec:{wall:'#54452f',ceil:['flat','#3d3a2c','#2d2b20'],floor:['#d2ab78','#c49b67',''],desk:['#c98548','#a9642d','#7a451e'],chair:'#d9622b',frame:'#33352b',view:'forest',shelf:['#a9592a','#7a3c18'],table:['#c98548','#a9642d','#7a451e'],rug:'#8f8a7d',sofa:'#d9622b',hang:'globe',tree:1}};
STYLE.world={...STYLE.fund,wall:'#e7e2d6',panel:''};BOARD.world=BOARD.research;STYLE.it={...STYLE.tech,wall:'#dfe6e6',rug:'#c9d3da'};STYLE.main={...STYLE.find,floor:['#e6e4de','#d9d6ce',''],rug:'#c9d3da',sofa:'#26292d'};
const BOOK=['#c8323c','#3f6fb0','#e0b040','#4f7a55','#efe8da','#6b4a3a','#2b2e33'];
const DECOR={
 lift:(b,x,y)=>{b(x-13,y-27,26,27,'#8f8b83');b(x-11,y-25,22,25,'#d8d4cb');b(x-1,y-25,1,25,'#8f8b83');b(x-10,y-24,8,23,'#e6e2d9');b(x+1,y-24,8,23,'#e6e2d9');b(x+15,y-13,2,4,'#6b2427');},
 plant:(b,x,y)=>{b(x-3,y-5,6,5,'#f7f5f1');b(x-3,y-1,6,1,'#cfcac0');b(x-1,y-11,2,6,'#5a7a4a');for(const [a,c,w] of [[-5,-13,4],[1,-14,4],[-3,-17,5],[-6,-10,4],[3,-11,4],[0,-19,3]])b(x+a,y+c,w,3,c%2?'#4f9160':'#3f7d52');},
 // 천장까지 닿는 가지 많은 나무
 tree:(b,x,y)=>{b(x-4,y-6,8,6,'#2b2d2f');b(x-1,y-24,1,18,'#6b5238');b(x,y-18,4,1,'#6b5238');b(x+3,y-22,1,4,'#6b5238');b(x-5,y-21,4,1,'#6b5238');for(const [a,c,w] of [[-9,-25,5],[-4,-30,6],[2,-28,5],[5,-23,5],[-7,-20,3],[3,-19,4],[-1,-25,4],[7,-27,3],[-3,-34,4]])b(x+a,y+c,w,2,(a+c)%2?'#6f9a55':'#4f7d45');},
 shelf:(b,x,y,S)=>{const [c,d]=S.shelf;b(x-12,y-30,24,30,c);b(x-11,y-29,22,28,d);b(x-1,y-29,1,28,c);for(let k=0;k<4;k++){b(x-11,y-23+k*7,22,1,c);for(let i=0;i<10;i++)if(i!==5&&(i*3+k*5)%7){const t=(i*2+k)%3;b(x-11+i*2.2,y-28+k*7+t,2,5-t,BOOK[(i+k*3)%7]);}}},
 coffee:(b,x,y,S)=>{b(x-13,y-9,26,2,S.table[0]);b(x-13,y-7,26,7,S.shelf[0]);b(x-1,y-7,1,6,S.shelf[1]);b(x-10,y-18,8,9,'#25282c');b(x-8,y-14,4,3,'#c8a24a');b(x+1,y-12,3,3,'#fff');b(x+5,y-12,3,3,'#e0b040');b(x+9,y-13,2,4,'#8fb8a0');},
 cooler:(b,x,y)=>{b(x-3,y-11,6,11,'#fff');b(x-3,y-1,6,1,'#c9c3b7');b(x-2,y-18,4,7,'#9fd0e8');b(x-2,y-18,4,1,'#c6e4f2');b(x-1,y-9,2,2,'#4a86e8');},
 sofa:(b,x,y,S)=>{const c=S.sofa;b(x-16,y-11,32,7,c);b(x-15,y-10,30,1,'rgba(255,255,255,.16)');b(x-16,y-6,32,5,c);b(x-16,y-6,32,1,'rgba(255,255,255,.22)');b(x-1,y-11,1,10,'rgba(0,0,0,.3)');b(x-18,y-8,4,7,c);b(x+14,y-8,4,7,c);b(x-15,y-1,2,1,'#111');b(x+13,y-1,2,1,'#111');},
 lamp:(b,x,y)=>{b(x-3,y-1,6,1,'#2b2d2f');b(x,y-22,1,21,'#2b2d2f');b(x,y-22,5,1,'#2b2d2f');b(x+2,y-21,7,3,'#2b2d2f');b(x+3,y-18,5,1,'#ffdf8a');},
 printer:(b,x,y)=>{b(x-7,y-7,14,7,'#e9e5dd');b(x-7,y-1,14,1,'#c9c3b7');b(x-6,y-13,12,6,'#5b6268');b(x-4,y-15,8,3,'#fff');b(x+3,y-11,2,1,'#3fbf8f');}};
// 창 한 칸. 창밖은 방마다 다름
function windowAt(b,x,w,night,S){const f=S.frame,v=S.view,top=v==='forest'||v==='skyline'||v==='glow'||v==='blind'?1:3,h=26-top;if(v==='long')return;
 b(x,top,w,h,f);const X=x+1,W=w-2,Y=top+1,K=h-2;
 if(v==='glow'){b(X,Y,W,K,night?'#e9dcc0':'#fbf6ea');for(let i=1;i<4;i++)b(X+Math.round(W*i/4),Y,1,K,f);b(X,Y+8,W,1,f);b(X,Y+17,W,1,f);for(let i=0;i<5;i++)b(X+2+i*6,Y+13,3,4,BOOK[(i*2+x)%7]);b(X,Y+17,W,1,f);return;}
 if(v==='dark'){b(X,Y,W,K,'#3a3b3a');b(X+3,Y+3,6,K-6,'#4c4e4c');b(X+Math.round(W*.7),Y+8,2,2,'#ffe2a0');}
 else if(v==='forest'){b(X,Y,W,K,night?'#16241a':'#7fa65a');for(let i=0;i<26;i++)b(X+(i*7+x)%(W-3),Y+(i*5)%(K-2),4,2,night?['#1d3022','#223a28'][i%2]:['#a9c97a','#5f8b45','#8fb768'][i%3]);for(const a of [4,13,22])b(X+(a+x)%(W-3),Y,2,K,night?'#0d140f':'#4a3d2c');}
 else{b(X,Y,W,K,night?'#1d2940':v==='blind'?'#e6ebec':'#cfe3ee');for(let i=0,k=X;k<X+W-4;k+=5,i++){const q=[7,11,5,9,16,6][(i+x)%6]+(v==='skyline'?3:0),z=Math.min(q,K-2);b(k,Y+K-z,4,z,night?'#111a2b':['#9ab2c0','#b7c4cb','#86a2b3'][i%3]);if(night)for(let n=1;n<z-1;n+=3)b(k+1+(n%2),Y+K-z+n,1,1,'#f2d680');}if(v==='blind')for(let i=0;i<K;i+=2)b(X,Y+i,W,1,night?'#2b3340':'#fbfbf9');}
 b(x+Math.floor(w/2),Y,1,K,f);b(X,Y+(v==='forest'?14:9),W,1,f);b(x-1,top+h,w+2,1,S.view==='city'?'#fff':f);}
function ceiling(b,W,S,night){const [k,c,d]=S.ceil,y=-TOP;b(0,y,W,TOP,c);
 if(k==='beam'){b(0,-3,W,3,d);for(let x=40;x<W;x+=96){b(x,y,9,TOP,d);b(x+9,y,2,TOP,'rgba(0,0,0,.12)');}for(let i=0;i<W/13;i++)b((i*37)%W,y+(i*5)%8,3,1,'rgba(255,255,255,.18)');b(0,y+3,W,1,'#d5d7d8');}
 else if(k==='wood'){for(let i=0;i<TOP;i+=3)b(0,y+i,W,1,d);for(let x=10;x<W;x+=29)b(x,y+(x%4)*3,1,3,d);b(0,-3,W,3,'#6d6a64');}
 else if(k==='light'){for(let x=0;x<W;x+=34)b(x,y,2,TOP,d);b(0,y+5,W,1,d);b(0,-3,W,3,d);}
 else{b(0,-2,W,1,d);if(d==='#f7e3b8')b(0,-3,W,1,'#1f1f20');}}
function hang(b,x,S){const k=S.hang,y=-TOP;if(k==='spot'){b(x-1,y+3,1,8,'#202326');b(x-2,-3,4,4,'#202326');b(x-1,1,2,1,'#ffe9b0');}else if(k==='bar'){b(x-14,y,1,9,'#a9abab');b(x+13,y,1,9,'#a9abab');b(x-16,-3,32,2,'#e9e9e6');b(x-16,-1,32,1,'#fff6da');}else if(k==='lamp'){b(x-18,y+4,36,2,'#2b2d2f');b(x-18,y+6,36,1,'#ffeec2');b(x,y,1,4,'#2b2d2f');}
 else if(k==='pendant'){for(const a of [-9,9]){b(x+a,y,1,11,'#fff');b(x+a-3,-1,7,4,'#fff');b(x+a-2,3,5,1,'#ffeec2');}b(x-9,-4,19,1,'#fff');}else if(k==='globe'){b(x,y,1,7,'#d9d2bd');b(x-3,-5,8,9,'#ffedc0');b(x-4,-3,10,5,'#ffedc0');b(x-2,-4,3,2,'#fffaf0');}else if(k==='dome'){b(x-2,-3,5,3,'#fff6e2');}}
const shade=new WeakMap();   // 캐릭터 둘레의 옅은 선. 흰 옷이 흰 벽에 묻히지 않게
const edge=px=>{if(!shade.has(px)){const S=new Set(px.map(([x,y])=>x+','+y)),o=new Map();for(const [x,y] of px)for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+a)+','+(y+c);if(!S.has(k))o.set(k,[x+a,y+c]);}shade.set(px,[...o.values()]);}return shade.get(px);};
// 자세마다 한 번만 그려 두고 다시 씀. 0~2 걸음, +3 왼쪽, +6 고개
const poses=new WeakMap();
function pose(px,k){if(!poses.has(px))poses.set(px,{});const all=poses.get(px);if(all[k])return all[k];const c=all[k]=document.createElement('canvas'),q=c.getContext('2d'),step=k%3,left=k%6>2,bob=k>5?1:0;c.width=14;c.height=17;
 const dot=(a,b,color)=>{q.fillStyle=color;q.fillRect((left?11-a:a)+1,b+1+(b<12?bob:0),1,1);};for(const [a,b] of edge(px))dot(a,b,'rgba(45,40,36,.5)');for(const [a,b,color] of px)if(!(b===13&&(step===1&&a<6||step===2&&a>=6)))dot(a,b,color);return c;}
// 보이는 화면이 여러 개라도 타이머는 하나
const shows=new Set();let timer=0;
function beat(f){shows.add(f);if(!timer)timer=setInterval(()=>{if(document.hidden||!shows.size){clearInterval(timer);timer=0;return;}for(const g of shows)g();},80);}
// 방 하나를 움직이는 틀. o: {ids(), layout(W), goal(), px(id), name(id), desks(), board:{kind}, table, max배율, view, state()}
function engine(cv,o){const hid=id=>!!o.hide?.(id,goal[id],who[id]);
 const g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)'),who={};let L=null,scale=2,dpr=1,goal={},frame=0,seen=false,sized='';
 const spot=id=>{const p=goal[id];return p.at==='seat'?L.seat[id]:p.at==='board'?L.board:p.at==='wait'?L.wait[id](p.slot):L.desk[id];},key=id=>goal[id].at+(goal[id].slot??'');
 const put=id=>{const p=spot(id);who[id]={x:p.x,y:p.y,path:[],walk:false,left:false,to:key(id),idle:60+Math.random()*260};};
 function size(){const w=cv.clientWidth,v=o.view();if(!w)return false;const s=w>=1100?o.max:2,d=devicePixelRatio||1,W=Math.floor(w/s),k=[W,s,d,v[1],o.ids().join(),o.state().kind].join('|');if(k===sized)return true;const wide=!L||L.W!==W;
  sized=k;scale=s;dpr=d;L=o.layout(W);cv.style.height=v[1]*s+'px';cv.width=Math.round(w*d);cv.height=Math.round(v[1]*s*d);for(const id of o.ids())if(wide||!who[id])put(id);return true;}
 // 책상과 탁자를 지나지 않도록 통로로 돌아감
 function route(w,p){w.path=Math.abs(w.x-p.x)<2&&Math.abs(w.y-p.y)<2?[p]:[{x:w.x,y:66},{x:p.x,y:66},p];}
 function step(){const v=o.speed||1.6;for(const [i,id] of o.ids().entries()){const w=who[id],k=key(id);if(w.to!==k){w.to=k;route(w,spot(id));if(o.speed&&w.x===L.desk[id].x&&w.y===L.desk[id].y)w.path.unshift({...L.desk[id],rest:i*6});}
   if(still.matches){const p=spot(id);w.x=p.x;w.y=p.y;w.path=[];w.walk=false;continue;}
   if(!w.path.length&&goal[id].at==='desk'&&!goal[id].work&&!hid(id)&&!o.state().steady&&--w.idle<0){w.idle=250+Math.random()*500;const home=L.desk[id],far=L.stroll||[],x=far.length&&Math.random()<.6?far[Math.floor(Math.random()*far.length)]:Math.max(8,Math.min(L.W-8,home.x+(Math.random()-.5)*50));w.path=[{x:home.x,y:66},{x,y:66},{x,y:66,rest:40},{x:home.x,y:66},{...home}];}
   const p=w.path[0];w.walk=false;if(!p)continue;const dx=p.x-w.x,dy=p.y-w.y,d=Math.hypot(dx,dy);
   if(d<=v){w.x=p.x;w.y=p.y;if(p.rest>0)p.rest--;else w.path.shift();continue;}
   w.x+=dx/d*v;w.y+=dy/d*v;w.walk=true;if(Math.abs(dx)>.5)w.left=dx<0;}}
 const on=q=>(x,y,w,b,c)=>{q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),w,b);},box=on(g);let back=null,backKey='';
 function person(id){const w=who[id],px=o.px(id),x=Math.round(w.x)-6,y=Math.round(w.y)-14,odd=w.walk&&frame%4<2,bob=!w.walk&&goal[id].work&&frame%6<3?1:0;box(x+1,y+13,10,2,'rgba(60,50,40,.22)');
  g.imageSmoothingEnabled=false;g.drawImage(pose(px,(w.walk?odd?1:2:0)+(w.left?3:0)+(bob?6:0)),x-1,y-1);}
 function chairAt(x,y,c){box(x-5,y-12,10,8,c);box(x-4,y-11,8,1,'rgba(255,255,255,.25)');}
 function deskAt(p,on,used,i,S){const x=p.x,y=p.y,[t,f,l]=S.desk;if(!used)chairAt(x,y,S.chair);
  box(x-10,y+6,20,1,'rgba(0,0,0,.18)');box(x-10,y-3,20,2,t);box(x-10,y-3,20,1,'rgba(255,255,255,.22)');box(x-10,y-1,20,1,'rgba(0,0,0,.22)');box(x-10,y,7,6,f);box(x-9,y+2,5,1,'rgba(0,0,0,.25)');box(x-9,y+4,5,1,'rgba(0,0,0,.25)');box(x+8,y,2,6,l);box(x-3,y,11,1,l);
  if(!used)return;box(x+2,y-9,8,6,'#1d2023');box(x+3,y-8,6,4,on?frame%4<2?'#4fd3a2':'#35a87f':'#5d666d');if(on)box(x+4,y-7+(frame>>2)%2,3,1,'#e9fff6');
  if(i%3===0){box(x-8,y-6,3,3,'#c8323c');box(x-5,y-5,1,1,'#c8323c');}else if(i%3===1){box(x-9,y-4,5,1,'#cfd6d8');box(x-8,y-5,5,1,'#fff');}else{box(x-8,y-5,3,2,'#d9825f');box(x-8,y-7,3,2,'#4f9160');}}
 function bubble(id){const b=goal[id].bubble,w=who[id];if(!b||w.path.length)return;const x=Math.round(w.x),y=Math.round(w.y)-(w.y>70?23:26);box(x-7,y-1,14,9,'#55595d');box(x-6,y,12,7,'#fff');box(x-1,y+7,2,2,'#55595d');
  if(b==='work'){const n=still.matches?3:Math.floor(frame/4)%4;for(let i=0;i<n;i++)box(x-4+i*3,y+3,2,2,'#222');}else if(b==='ask'){box(x-1,y+1,2,3,'#b8860b');box(x-1,y+5,2,1,'#b8860b');}else{const c=COLOR[b]||COLOR.none;if(b==='찬성'||b==='반대')for(let i=0;i<4;i++)box(x-1-i,y+(b==='찬성'?1+i:4-i),2+i*2,1,c);else box(x-4,y+3,8,2,c);}}
 function scene(b,st,W,T,bx,s,S){const free=(x,w)=>L.wall.every(([a,z])=>x+w<a||x>z);ceiling(b,W,S,st.night);b(0,0,W,WALL,S.wall);
  if(S.panel)for(let x=18;x<W;x+=26){b(x,0,1,WALL,S.panel);if(S.dots){b(x+5,6,1,1,'#6f6a61');b(x+5,20,1,1,'#6f6a61');}}if(S.panel)b(0,14,W,1,S.panel);
  const [f,l,edge2]=S.floor;b(0,WALL,W,H-WALL,f);for(let i=0;i<W*1.2;i++)b((i*53)%W,WALL+3+(i*31)%(H-WALL-3),2,1,l);if(edge2){b(0,WALL,W,9,edge2);for(let x=14;x<W;x+=26)b(x,WALL,1,9,'#3a1f12');}
  if(S.view==='long'){ // 벽 전체의 긴 선반과 사다리
   for(let r=0;r<3;r++){b(L.logo?64:3,8+r*8,W-(L.logo?70:6),1,S.shelf[1]);for(let x=(L.logo?68:6)+r*9,i=r;x<W-10;x+=13,i++)if(i%3&&free(x,7))b(x,(i%2?4:5)+r*8,i%2?3:7,i%2?4:3,BOOK[i%7]);}const q=T-46;b(q,1,1,34,'#9a9c9c');b(q+7,1,1,34,'#9a9c9c');for(let y=4;y<34;y+=5)b(q,y,8,1,'#9a9c9c');}
  if(S.felt)for(let x=4;x<T-40;x+=60)b(x,18,44,11,'#b9b3a9');
  const wide=S.view==='forest'||S.view==='skyline'||S.view==='glow'||S.view==='blind',gap=wide?31:38;for(let x=wide?2:6;x<W-30;x+=gap)if(free(x,30))windowAt(b,x,30,st.night,S);
  if(S.column&&W>250){const x=T-s-27;b(x,-TOP,9,TOP+36,'#a39d92');b(x+9,-TOP,2,TOP+36,'#8a857b');}
  b(0,WALL-1,W,1,'rgba(0,0,0,.14)');b(0,WALL,W,1,'rgba(0,0,0,.28)');
  // 창에서 들어온 빛
  if(!st.night&&!['dark','glow','long'].includes(S.view))for(let x=20;x<W;x+=62)for(let i=0;i<14;i++)b(x+i,WALL+4+i*2,20,2,'rgba(255,246,220,.13)');
  // 벽의 화면: 부서마다 다른 그림. 전체 사무실은 검색 진행
  const q=bx-17;b(q,3,34,23,'#101214');b(q+1,4,32,21,'#1c2126');const inB=(x,y,w,h,c)=>b(q+1+x,4+y,w,h,c);if(st.kind)BOARD[st.kind](inB);else if(st.phase==='scan'){inB(3,9,26,3,'#3a4248');inB(3,9,Math.round(26*st.progress),3,'#3fbf8f');}else for(let i=0;i<4;i++)inB(4,3+i*4,[18,12,22,15][i],1,st.phase==='grade'?'#d0d0d0':'#5d666d');
  if(S.rug){b(T-s-15,48,s*2+30,31,'rgba(0,0,0,.12)');b(T-s-14,48,s*2+28,30,S.rug);}for(const [n,x,y] of L.decor)DECOR[n](b,x,y,S);hang(b,T,S);if(L.desks.length>2)for(let i=0;i<L.desks.length;i+=S.hang==='spot'?1:2)if(L.desks[i].x>66||!L.logo)hang(b,L.desks[i].x,S);
  if(S.ceil[0]==='light')b(0,0,W,WALL+20,'rgba(255,240,205,.07)');if(st.night)b(0,-TOP,W,H+TOP,'rgba(14,18,34,.16)');}
 function draw(){const st=o.state(),view=o.view(),off=view[0],W=L.W+1,ids=o.ids(),T=L.table,bx=L.sign;g.setTransform(scale*dpr,0,0,scale*dpr,0,-off*scale*dpr);
  const S=STYLE[st.kind]||STYLE.main,s=L.half,k=[sized,st.night,st.kind,st.phase,st.progress,T,L.desks.length].join('|');if(k!==backKey){backKey=k;back??=document.createElement('canvas');back.width=cv.width;back.height=Math.round((H+TOP)*scale*dpr);const q=back.getContext('2d');q.setTransform(scale*dpr,0,0,scale*dpr,0,TOP*scale*dpr);scene(on(q),st,W,T,bx,s,S);if(L.logo){q.font='9px Chewy,Impact,sans-serif';q.textAlign='center';q.fillStyle=['risk','review','sec','boss'].includes(st.kind)?'#f1e6d2':'#b3262f';q.fillText('PARTISANS',L.logo,17);}}
  g.setTransform(1,0,0,1,0,0);g.drawImage(back,0,-Math.round((off+TOP)*scale*dpr));g.setTransform(scale*dpr,0,0,scale*dpr,0,-off*scale*dpr);
  const order=[...ids.filter(id=>!hid(id)).map(id=>({y:who[id].y,f:()=>person(id)})),...L.desks.map((p,i)=>({y:p.y+1,f:()=>{const id=ids.find(k=>L.desk[k]===p);deskAt(p,!!id&&goal[id].work&&goal[id].at==='desk',!!id,i,S);}})),
   {y:50,f:()=>{for(const a of [-s+7,s-7])chairAt(T+a,56,S.chair);}},{y:62,f:()=>{const [t,f,l]=S.table;box(T-s,65,s*2,1,'rgba(0,0,0,.18)');box(T-s,51,s*2,9,t);for(let i=0;i<3;i++)box(T-s+3+i*9,53+i*2,s,1,'rgba(0,0,0,.07)');box(T-s,51,s*2,1,'rgba(255,255,255,.3)');box(T-s,60,s*2,2,f);box(T-s+2,62,2,4,l);box(T+s-4,62,2,4,l);box(T-s+5,54,5,3,'#f4f1ea');box(T+s-10,54,5,3,'#f4f1ea');box(T-1,53,3,3,'#4f9160');}}];
  order.sort((a,c)=>a.y-c.y).forEach(q=>q.f());ids.filter(id=>!hid(id)).forEach(bubble);
  o.moved?.(id=>who[id]?{x:who[id].x*scale,y:(who[id].y-(goal[id].bubble?26:17)-off)*scale}:{x:bx*scale,y:(WALL-off)*scale});
  g.setTransform(dpr,0,0,dpr,0,-off*scale*dpr);g.textAlign='center';
  g.font='12px Chewy,Jua,"Noto Sans KR",sans-serif';g.lineWidth=3;g.lineJoin='round';g.strokeStyle='rgba(255,255,255,.9)';g.fillStyle='#2a2a2a';
  for(const id of ids){if(hid(id))continue;const w=who[id],t=[...o.name(id)].slice(0,5).join(''),x=Math.round(w.x)*scale,desk=goal[id].at==='desk'&&!w.path.length,y=desk?(L.desk[id].y+7)*scale+9:w.y>70?(Math.round(w.y)+1)*scale+9:(Math.round(w.y)-15)*scale-2;g.strokeText(t,x,y);g.fillText(t,x,y);}}
 function show(){if(!seen||document.hidden||!cv.clientWidth)return;frame++;if(size()){step();draw();}}
 const go=()=>{if(!seen||document.hidden)return;if(still.matches)show();else beat(show);};
 new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;if(seen)go();else shows.delete(show);}).observe(cv);document.addEventListener('visibilitychange',go);addEventListener('resize',go);
 const pos=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/scale,y:(e.clientY-r.top)/scale+o.view()[0]};};
 // 누른 자리의 직원. 글자 편집에서 캐릭터를 바꿀 때도 씀
 cv.who=e=>{if(!L)return null;const {x,y}=pos(e);return o.ids().filter(id=>who[id]&&!hid(id)).map(id=>({id,d:Math.abs(who[id].x-x)+Math.abs(who[id].y-9-y)/1.5})).filter(q=>q.d<11).sort((a,b)=>a.d-b.d)[0]?.id||null;};
 cv.addEventListener('mousemove',e=>{cv.style.cursor=cv.who(e)?'pointer':'';});
 return {pos,L:()=>L,look:()=>L?Object.fromEntries(o.ids().map(id=>[id,{x:who[id].x*scale,y:(who[id].y-7-o.view()[0])*scale,at:goal[id].at,bubble:goal[id].bubble,still:!who[id].path.length&&who[id].to===key(id)}])):null,
  update(n){goal=n;if(L){L=o.layout(L.W);for(const id of o.ids())if(!who[id])put(id);}go();}};}
// 가구 자리. 넓을수록 라운지·책장이 늘어남
function dress(L,end){const T=L.table,W=L.W;L.half=Math.min(26,Math.round(W*.055)+12);L.sign=T;L.wall=[[T-20,T+20]];L.decor=[];L.stroll=[];if(W>=300){L.logo=31;L.wall.push([0,62]);}
 const gap=T-L.half-16-end;if(gap>34){const x=end+Math.min(26,gap/2);L.decor.push(['shelf',x,41]);L.wall.push([x-12,x+12]);L.stroll.push(x);if(gap>75)L.decor.push(['printer',x+24,43],['plant',x+40,44]);}
 let x=T+L.half+30;const room=(L.edge??W)-6;if(room-x>60){L.decor.push(['coffee',x+4,42]);L.stroll.push(x+4);x+=30;if(room-x>10&&(room-x<36||room-x>70)){L.decor.push(['cooler',x,42]);x+=16;}if(room-x>36){L.decor.push(['sofa',x+18,46]);L.stroll.push(x+18);x+=40;}if(room-x>50){L.decor.push(['lamp',x-2,46],['shelf',x+16,41]);L.wall.push([x+4,x+28]);x+=36;}if(room-x>20)L.decor.push(['tree',room-9,46]);}
 else if(room-T-L.half>16&&!L.edge)L.decor.push(['tree',W-11,46]);return L;}
// 1층 로비와 회의실. 직원은 자기 부서에 있다가 회의나 보고가 있을 때만 승강기로 내려옴. h: {canvas, team:[{id}], pixels:m=>[[x,y,색]], name:m=>글, open:id=>{}}
function create(h){const cv=h.canvas;let st={meeting:null,phase:'',waiting:{},progress:0,night:false,talk:null},px={};const of=Object.fromEntries(h.team.map(m=>[m.id,m]));
 const looks=()=>{px=Object.fromEntries(h.team.map(m=>[m.id,h.pixels(m)]));};looks();
 const e=engine(cv,{ids:()=>ALL,max:3,view:()=>[-TOP,H+TOP],state:()=>st,px:id=>px[id],name:id=>h.name(of[id]),moved:h.moved,speed:3.2,hide:(id,g,w)=>g?.at==='desk'&&!w?.path.length,layout(W){const L=layout(W),x=W>=300?84:18;L.desks=[];for(const id of ALL)L.desk[id]={x,y:40};dress(L,x+16);L.decor.push(['lift',x,WALL+1]);L.wall.push([x-14,x+18]);return L;}});e.update(plan(st));
 cv.addEventListener('click',v=>{const id=cv.who(v),L=e.L();if(id)h.open(id);else if(L){const {x,y}=e.pos(v);if(Math.abs(x-L.table)<28&&y>50&&y<68)h.table();}});cv.look=e.look;const down=id=>{const g=plan(st)[id];return !!g&&g.at!=='desk';};   // 시험에서 자리를 확인
 return {down,looks(){looks();e.update(plan(st));},set(s){st={...st,...s};e.update(plan(st));}};}
// 부서 방. 자리 네 개 가운데 빈 책상은 직원을 더할 수 있는 자리. 부서 회의 중이면 탁자에 모임
// h: {canvas, kind, open(id)} · set({people:[{id,px,name,work}], meeting, night, kind, tall})
function room(h){const cv=h.canvas;let st={people:[],meeting:false,night:false,kind:h.kind,tall:h.tall};const of=id=>st.people.find(p=>p.id===id);
 const e=engine(cv,{ids:()=>st.people.map(p=>p.id),max:3,view:()=>st.tall?[-TOP,H+TOP]:[25,43],state:()=>st,px:id=>of(id).px,name:id=>of(id).name,hide:id=>!!of(id)?.away,layout(W){const step=Math.max(21,Math.min(44,W*.13)),x0=Math.max(13,step*.6),n=st.kind==='boss'?1:Math.max(4,st.people.length),table=Math.round(Math.min(Math.max(x0+step*(n-1)+42,W*.66),x0+step*(n-1)+170)),s=Math.min(17,Math.max(13,W*.04)),L={W,table,desk:{},seat:{},wait:{},desks:Array.from({length:n},(_,i)=>({x:Math.round(x0+step*i),y:54}))};L.board={x:table,y:50};
   st.people.forEach((p,i)=>{L.desk[p.id]=L.desks[i];L.seat[p.id]=[{x:table-s,y:51},{x:table+s,y:51},{x:table-s*.6,y:76},{x:table+s*.6,y:76},{x:table,y:51}][i];});return dress(L,L.desks[n-1].x+12);}});
 if(h.open)cv.addEventListener('click',v=>{const id=cv.who(v);if(id)h.open(id);});cv.room=()=>({...st,people:st.people.map(p=>({id:p.id,name:p.name,work:p.work,...(p.away?{away:true}:{})})),look:e.look()});   // 시험에서 확인
 return {set(n){st={...st,...n};e.update(Object.fromEntries(st.people.map(p=>[p.id,{at:st.meeting?'seat':'desk',bubble:p.work?'work':'',work:p.work}])));}};}
// 그림이 있으면 house.js 의 층 화면으로, 없으면 위의 도트 방으로. 고르기 전에 온 지시는 모아 둠
const pick=(make,art)=>{let real=null,held={};globalThis.PartisanArt.ready.then(i=>{real=i?art():make();real.set(held);});return {set(n){held={...held,...n};real?.set(held);},looks(){real?.looks?.();}};};
const lobby=h=>{let st={meeting:null,phase:'',waiting:{},progress:0,night:false,talk:null};const p=pick(()=>create(h),()=>(globalThis.PartisanStudio?.on()?PartisanStudio:globalThis.PartisanHouse).lobby(h,plan));return {looks:p.looks,set(n){st={...st,...n};p.set(st);},down:id=>{const g=plan(st)[id];return !!g&&g.at!=='desk';}};};
return {IDS,ALL,layout,plan,create:lobby,room:h=>pick(()=>room(h),()=>({set(){}}))};
});
