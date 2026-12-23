/* 사옥 방 — 그림 방 안에 가구를 놓고 사람이 실제 상태대로 움직임. office.js 와 같은 입구(create, room)를 가짐.
   배치 단위는 미터(u 오른쪽 앞, v 왼쪽 앞). 일이 생길 때만 일어나 가구를 돌아 걷고, 발은 움직인 거리만큼만 나감. 빛은 서울의 지금 해 위치 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanRooms=api;})(globalThis,function(root){
'use strict';
const DIR=[[1,0],[0,1],[-1,0],[0,-1]],ROOM={x:700,y:460,k:1},lerp=(a,b,t)=>a+(b-a)*t;
// 자리는 앉은 사람의 앞(d)만 정하면 책상·의자·곁에 설 자리가 따라옴. more 는 직원이 늘 때만 놓는 책상
const huddle=({u,v,d})=>{const [a,b]=DIR[d],at=(f,s,q)=>({u:u+a*f-b*s,v:v+b*f+a*s,d:q,stand:true}),r=(d+1)%4,l=(d+3)%4;return d===0?[at(1.62,-.45,2),at(1.62,.5,2),at(.1,1.05,3),at(.9,1.35,3)]:d===3?[at(.02,-.98,0),at(.02,.98,2),at(-.95,-.45,3),at(-.95,.5,3)]:[at(.02,.98,3),at(.02,-.98,1),at(-.95,.45,2),at(-.95,-.5,2)];};
const make=(n,first,more=[])=>{const L={items:[],desks:[],seats:[],door:[1,.35]};
 L.add=(...a)=>(L.items.push(...a),L);
 L.seat=(u,v,d,name='eames',o={})=>{if(name)L.items.push([name,u,v,d,o]);L.seats.push({u,v,d});return L;};
 L.around=(u,v,r,o={})=>L.seat(u-r,v,0,'eames',o).seat(u,v-r,1,'eames',o).seat(u+r,v,2,'eames',o).seat(u,v+r,3,'eames',o);
 for(const [u,v,d,o={}] of first?[first,...more].slice(0,Math.max(1,n)):[]){const [a,b]=DIR[d],x=u-a*.62,y=v-b*.62;L.items.push([o.counter?'counter':'desk',u,v,d,o],['chair',x,y,d,{c:o.chair||'red'}]);L.desks.push({u:x,v:y,d});}
 // 부서 회의는 부서장 책상 곁에 모여 섬. 첫 자리는 부서장, 나머지는 곁에 서는 자리
 if(first)L.seats=[L.desks[0],...huddle(L.desks[0])];return L;};
// 왼쪽과 오른쪽을 바꾼 방
const flip=L=>{const D=[1,0,3,2],W=/^(screen|poster|clocks|pins|calendar)$/,p=s=>({...s,u:s.v,v:s.u,d:D[s.d]});L.items=L.items.map(([n,a,b,d=0,o])=>W.test(n)?[n,a,b,1-d,o]:[n,b,a,D[d],o]);for(const k of ['desks','seats'])L[k]=L[k].map(p);L.door=[L.door[1],L.door[0]];return L;};
/* 방마다 놓는 것은 세 가지뿐: 직원 수만큼의 책상, 그 부서를 알아볼 벽 하나, 일에 쓰는 물건 하나. 화분·깔개·장식 의자는 두지 않음 */
const PLAN={
 // 종목발굴부: 벽 전체의 검색 화면
 find(n){const o={n:2,chair:'ochre'};return make(n,[3.1,1.9,3,o],[[.72,2.1,2,o],[.72,3.65,2,o],[3.1,4.05,3,o]]).add(['screen',2.35,4.85,1,{z0:1.2,z1:2.3,k:'list'}],...(n<3?[['side',.34,3.95,0,{w:1.3,top:'print',doors:['ochre','cream','blue']}]]:[]));},
 // 기술분석부: 큰 차트 화면과 그림판
 tech(n){const o={n:3,chair:'blue',c:'walnut'};return flip(make(n,[3.1,1.9,3,o],[[.72,2.1,2,o],[.72,3.65,2,o],[3.1,4.05,3,o]]).add(['screen',2.35,4.85,1,{z0:1.2,z1:2.3,k:'chart'}],...(n<3?[['white',.36,3.95,0,{}]]:[])));},
 // 리서치부: 서가 앞의 두 자리
 research(n){const o={chair:'black',c:'walnut',lamp:'green',paper:1};const L=make(n,[4.1,1.8,3,o],[[1.95,2.3,2,o],[1.95,3.8,2,o],[4.6,4.6,3,o]]);L.door=[2.8,5.3];return L;},
 // 운용부: 보유 막대 화면
 fund(n){const o={n:2,chair:'navy',c:'walnut'};const L=make(n,[3.1,2.2,3,o],[[.75,3.3,2,o],[.75,4.85,2,o],[4.9,4.6,3,o]]).add(['screen',1.4,4,1,{z0:1.25,z1:2.3,k:'bars'}],['side',5.55,.36,1,{w:1.1,doors:['navy','cream']}]);L.door=[4.6,.35];return L;},
 // 리스크관리부: 서버와 계기판
 risk(n){const o={n:3,two:1,chair:'grey',c:'cream',d:'grey'};const L=make(n,[3.2,2.1,3,o],[[3.2,4.7,3,o],[5.2,3.9,3,o],[1.4,4.7,3,o]]).add(['screen',1.5,4.5,1,{z0:1.3,z1:2.35,k:'gauge'}],...[.75,1.38,2.01].map(v=>['rack',.42,v,0]));L.door=[5.2,.35];return L;},
 // 매매부: 호가 화면과 세계 시계
 trade(n){const o={n:3,two:1,chair:'red',c:'cream'};const L=make(n,[3,2.2,3,o],[[.75,3.3,2,o],[.75,4.85,2,o],[4.9,4.6,3,o]]).add(['screen',.9,3.9,1,{z0:1.02,z1:1.88,k:'book'}],['clocks',1,1.5,1,{z0:1.94,z1:2.42}],['clocks',2.15,2.65,1,{z0:1.94,z1:2.42}],['clocks',3.3,3.8,1,{z0:1.94,z1:2.42}]);L.door=[4.6,.35];return flip(L);},
 // 성과평가부: 기록 서가와 붙임판
 review(n){const o={chair:'green',lamp:'green',paper:1};const L=make(n,[3.2,2.1,3,o],[[.75,2.1,2,o],[.75,3.6,2,o],[4.9,4.6,3,o]]).add(['pins',2.1,3.2,0,{z0:1.1,z1:2.1}],['shelf',.3,5.3,0,{w:1.5,h:1.9,seed:2}]);L.door=[1.2,.35];return flip(L);},
 // IT부: 두 화면을 나란히 놓고 견줌
 it(n){const o={n:2,two:1,chair:'blue',c:'white'};const L=make(n,[3.2,2.1,3,o],[[3.2,4.7,3,o],[5.2,3.9,3,o],[1.4,4.7,3,o]]).add(['screen',1.45,2.9,1,{z0:1.25,z1:2.2,k:'list'}],['screen',3.1,4.55,1,{z0:1.25,z1:2.2,k:'bars'}],['rack',.42,.75,0],['rack',.42,1.38,0]);L.door=[5.2,.35];return L;},
 // 비서실: 안내대와 달력
 sec(n){const o={chair:'pink',paper:1};const L=make(n,[3.2,1.9,0,{w:1.9,counter:1,chair:'pink'}],[[.8,3.4,2,o],[.8,4.95,2,o],[4.9,3.9,3,o]]).add(['calendar',2.5,3.5,1,{z0:1.2,z1:2.2}]);L.door=[1.25,.7];return L;},
 // 대표실: 큰 책상과 손님 의자
 boss(n){const L=make(n,[2.9,2.7,0,{chair:'black',c:'walnut',lamp:'ochre',paper:1}]).add(['side',.34,4.7,0,{w:2,doors:['walnut','ochre','walnut','red']}],['sofa',4.5,.62,1,{c:'leather',w:2}]);L.door=[1.2,.35];return L;},
 // 1층 회의실
 meet(){const L=make(0);for(const [u,v,d] of [[4.2,2.5,1],[3.15,2.5,1],[5.25,2.5,1],[3.15,4.15,3],[4.2,4.15,3],[5.25,4.15,3]])L.seat(u,v,d);L.add(['table',4.2,3.32,1,{a:1.05,b:3.1,set:3,v:'ochre',c:'teak'}],['screen',1.35,3.5,1,{z0:1.12,z1:2.12,k:'scan'}]);L.door=[5.05,.35];
  // 뒤에 서는 자리 여섯과 화면 곁의 비서실장
  L.stands=[...[[3.6,1.1,1],[4.45,1.1,1],[5.75,1.35,1],[1.25,5.3,3],[1.95,5.45,3],[2.65,5.6,3]].map(([u,v,d])=>({u,v,d,stand:true})),{u:2.62,v:1.15,d:1,stand:true}];return L;},
 // 라운지: 점심에만 씀
 lounge(){const L=make(0);for(const [u,v,c] of [[4.4,1.9,'red'],[4.4,4.5,'blue'],[1.9,4.3,'ochre']])L.around(u,v,.84,{c}).add(['round',u,v,0,{r:.52,c:'teak'}]);L.add(['counter',1.5,1.95,0,{w:2,set:'coffee'}]);L.door=[.4,5.6];return L;}};
// 앞쪽에 선 벽. 가구와 사람을 그린 뒤 방 그림에서 이 부분만 다시 덮음
const FRONT={find:[[140,713],[700,968],[1260,713],[1400,800],[1400,1179],[0,1179],[0,800]],research:[[55,362],[529,590],[529,1012],[529,1179],[0,1179],[0,362]],risk:[[140,770],[718,1040],[718,1179],[0,1179],[0,620]]};FRONT.tech=FRONT.find;FRONT.it=FRONT.risk;
// IT부는 따로 그린 방이 올 때까지 설비가 있는 리스크관리부 방 그림을 같이 씀
const SHELL={it:'risk'},shell=k=>SHELL[k]||k;
const plans={},planOf=(k,n=1)=>plans[k+'|'+n]??=Object.assign((PLAN[k]||PLAN.find)(n),{kind:k});
// ── 길: 가구를 피해 가장 짧은 길을 찾고 곡선으로 다듬음
const G=.2;
function grid(plan){if(plan.grid)return plan.grid;const {kind}=plan,n=Math.ceil(6.2/G),b=new Uint8Array(n*n),F=root.PartisanFurniture;for(const it of plan.built)if(it.foot){const [a,c,d,e]=it.foot;for(let i=Math.max(0,Math.floor((a-.14)/G));i<=Math.min(n-1,Math.floor((c+.14)/G));i++)for(let j=Math.max(0,Math.floor((d-.14)/G));j<=Math.min(n-1,Math.floor((e+.14)/G));j++)b[i*n+j]=1;}
 if(kind==='meet')for(let i=0;i<12;i++)for(let j=4;j<24;j++)b[i*n+j]=1;return plan.grid={n,b};}
// 의자에 앉고 일어날 때 딛는 옆자리. 가구가 없는 쪽을 고름
function beside(g,s){if(s.stand||s.door)return s;const [a,b]=DIR[s.d],ok=(u,v)=>{const i=Math.floor(u/G),j=Math.floor(v/G);return i>0&&j>0&&i<g.n-1&&j<g.n-1&&!g.b[i*g.n+j];};for(const [f,k] of [[0,.62],[0,-.62],[-.62,0],[-.5,.5],[-.5,-.5],[0,.85],[0,-.85]]){const u=s.u+a*f-b*k,v=s.v+b*f+a*k;if(ok(u,v))return {u,v};}return s;}
function route(g,a,z,sit,end){const {n,b}=g,c=v=>Math.max(1,Math.min(n-2,Math.floor(v/G))),free=(i,j)=>i>0&&j>0&&i<n-1&&j<n-1&&!b[i*n+j],near=(u,v)=>{let q=[c(u),c(v)];if(free(...q))return q;for(let r=1;r<12;r++){let best=null,bd=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r&&free(q[0]+i,q[1]+j)){const d=i*i+j*j;if(d<bd){bd=d;best=[q[0]+i,q[1]+j];}}if(best)return best;}return q;};
 const s=near(a.u,a.v),e=near(z.u,z.v),S=s[0]*n+s[1],E=e[0]*n+e[1],cost=new Float32Array(n*n).fill(1e9),from=new Int32Array(n*n).fill(-1),open=[S];cost[S]=0;
 while(open.length){let m=0;for(let k=1;k<open.length;k++)if(cost[open[k]]+h(open[k])<cost[open[m]]+h(open[m]))m=k;const p=open.splice(m,1)[0];if(p===E)break;const i=p/n|0,j=p%n;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)if((x||y)&&free(i+x,j+y)&&(!x||!y||free(i+x,j)&&free(i,j+y))){const q=(i+x)*n+j+y,d=cost[p]+Math.hypot(x,y);if(d<cost[q]-1e-4){if(cost[q]>1e8)open.push(q);cost[q]=d;from[q]=p;}}}
 function h(p){return Math.hypot((p/n|0)-e[0],p%n-e[1]);}
 let pts=[];if(cost[E]<1e8)for(let p=E;p>=0;p=from[p])pts.unshift([((p/n|0)+.5)*G,(p%n+.5)*G]);
 const see=(p,q)=>{const k=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/.08);for(let t=0;t<=k;t++)if(!free(Math.floor(lerp(p[0],q[0],t/k)/G),Math.floor(lerp(p[1],q[1],t/k)/G)))return false;return true;};
 const out=pts.length?[pts[0]]:[];for(let i=0;i<pts.length-1;){let j=pts.length-1;while(j>i+1&&!see(pts[i],pts[j]))j--;out.push(pts[j]);i=j;}
 let way=[...(sit?[[sit.u,sit.v]]:[]),[a.u,a.v],...out,[z.u,z.v],...(end?[[end.u,end.v]]:[])].filter((p,i,q)=>!i||Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1])>.05);
 for(let r=0;r<3;r++)way=way.flatMap((p,i)=>i===0||i===way.length-1?[p]:[[lerp(p[0],way[i-1][0],.22),lerp(p[1],way[i-1][1],.22)],[lerp(p[0],way[i+1][0],.22),lerp(p[1],way[i+1][1],.22)]]);
 const len=[0];for(let i=1;i<way.length;i++)len.push(len[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));return {way,len,all:len.at(-1),i:0};}
const along=(r,s)=>{while(r.i<r.len.length-2&&r.len[r.i+1]<s)r.i++;const i=r.i,t=(s-r.len[i])/Math.max(1e-6,r.len[i+1]-r.len[i]);return [lerp(r.way[i][0],r.way[i+1][0],t),lerp(r.way[i][1],r.way[i+1][1],t)];};
// ── 화면 여러 개가 한 박자를 나눠 씀. 걷는 방은 매 프레임, 가만히 있는 방은 드물게
const shows=new Set();let on=false,count=0,rooms=0;function beat(){if(document.hidden||!shows.size){on=false;return;}count++;for(const f of shows)f(count);requestAnimationFrame(beat);}
const start=()=>{if(!on){on=true;requestAnimationFrame(beat);}};
const BUB={찬성:'#c5503f',반대:'#5d86a6',중립:'#8b8b8b',none:'#555'};
// 방 하나. o:{ids(), goal(id)->{at:desk|seat|wait|out|spot,slot,bubble,work,hide}, look(id), name(id), kind(), night, tall(), moved, spare(걷기 허용)}
function stage(cv,o){const A=root.PartisanArt,F=root.PartisanFurniture,info=A.info(),g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)'),who={};let kind='',plan=null,scale=1,dpr=1,W=0,H=0,top=0,seen=false,sized='',back=null,over=null,lit='',last=0,L=null,moving=false,born=performance.now();const turn=rooms++;
 const v=()=>ROOM,P=(a,b,z=0)=>F.P(ROOM,a,b,z),iw=()=>info.rooms.w,ih=()=>info.rooms.h;
 function size(){const w=cv.clientWidth,k=o.kind();if(!w)return false;const tall=o.tall?.()!==false,d=Math.min(2,devicePixelRatio||1),num=o.desks?.()||1,key=[w,d,k,tall,num].join('|');if(key===sized)return true;const next=planOf(k,num),change=next!==plan;sized=key;kind=k;plan=next;scale=w/iw();dpr=d;W=w;top=tall?0:ih()*.33;H=Math.round(tall?ih()*scale:iw()*.27*scale);cv.style.height=H+'px';cv.width=Math.round(w*d);cv.height=Math.round(H*d);
  const s=scale*d;if(plan.scale!==s){plan.scale=s;plan.built=F.build(plan.items,v(),s,info);}lit='';if(change)for(const id in who)delete who[id];return true;}
 // 있을 곳. desk 제자리, seat 회의 자리, visit 보고하러 온 사람이 서는 자리, out 문밖
 const spotOf=(id,q)=>{const i=o.ids().indexOf(id),n=q.at,s=n==='seat'?plan.seats[(q.slot??i)%plan.seats.length]:n==='visit'?plan.seats[1+(q.slot||0)%4]:n==='stand'?plan.stands[q.slot]:n==='desk'?plan.desks[i]||plan.seats[1+i%4]:null;return s||{u:plan.door[0],v:plan.door[1],d:0,door:true};};
 const keyOf=q=>q.at+(q.slot??''),poseOf=s=>s.stand||s.door?s.d<2?'talk':'back':s.d<2?'sit':'type',sits=p=>p==='sit'||p==='type';
 // 앞모습 그림은 오른쪽 앞을, 뒷모습 그림은 왼쪽 뒤를 봄. 반대쪽일 때만 뒤집음
 const flipOf=(x,pose)=>(pose==='back'||pose==='type')?x>0:x<0,faceOf=s=>flipOf(DIR[s.d][0]-DIR[s.d][1],poseOf(s));
 const put=(id,q)=>{const s=spotOf(id,q);return who[id]={u:s.u,v:s.v,s,to:keyOf(q),route:null,gone:q.at==='out',pose:poseOf(s),flip:faceOf(s),step:0,speed:0,mix:1,seed:[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%17,turn:1};};
 const go=(w,s)=>{const gr=grid(plan),up=!w.route&&sits(w.pose)?beside(gr,w.s):null;w.route=route(gr,up||w,beside(gr,s),up?w:null,sits(poseOf(s))?s:null);w.s=s;w.done=0;w.gone=false;w.hu=w.hv=undefined;};
 // 할 일이 바뀔 때만 움직임. 혼자 일어나 돌아다니는 동작은 없음
 function move(id,i,dt){const q=o.goal(id),w=who[id]||put(id,q),k=keyOf(q);if(w.to!==k){w.to=k;const s=spotOf(id,q);if(still.matches||w.gone&&q.at==='out')put(id,q);else{w.wait=i*.35;if(w.gone){w.u=plan.door[0];w.v=plan.door[1];w.pose='stand';}w.next=s;}}
  if(w.next&&(w.wait-=dt)<=0){go(w,w.next);w.next=null;}
  if(w.route){moving=true;const r=w.route,left=r.all-w.done,want=Math.min(1.15,.25+left*1.5,.3+w.done*2.2);w.speed+=(want-w.speed)*Math.min(1,dt*7);const ds=Math.min(left,w.speed*dt);w.done+=ds;const [a,b]=along(r,w.done),du=a-w.u,dv=b-w.v,m=Math.hypot(du,dv);
   if(m>1e-5){const t=Math.min(1,dt*12);w.hu=lerp(w.hu??du/m,du/m,t);w.hv=lerp(w.hv??dv/m,dv/m,t);w.step+=m/(2*A.STRIDE/.58);}w.u=a;w.v=b;const n=Math.hypot(w.hu??1,w.hv??0)||1,x=((w.hu??1)-(w.hv??0))/n,y=((w.hu??1)+(w.hv??0))/n,first=!w.going,bk=!first&&Math.abs(y)<.08?w.pose==='back':y<0,pose=bk?'back':'stand',f=!first&&pose===w.pose&&Math.abs(x)<.08?w.flip:flipOf(x,pose);w.going=true;
   if(f!==w.flip||pose!==w.pose){w.flip=f;w.pose=pose;w.turn=0;}w.stride=[100.6*x/.654,51.4*y/.654];w.walk=Math.min(1,(w.walk||0)+dt*5);
   if(left<.004||r.all-w.done<.004){w.route=null;w.going=false;w.speed=0;w.hu=w.hv=undefined;w.u=w.s.u;w.v=w.s.v;w.gone=!!w.s.door;w.mix=0;w.walk=0;w.pose=poseOf(w.s);w.flip=faceOf(w.s);}}
  else w.walk=0;
  w.turn=Math.min(1,w.turn+dt*7);w.mix=Math.min(1,w.mix+dt*4);if(w.route||w.next||w.mix<1)moving=true;return w;}
 // 앉으면 의자보다 조금 앞에 발이 있음. 앉는 순간에는 몸이 살짝 내려앉음
 function draw1(w,id,t){const q=o.goal(id),look=o.look(id);if(!look)return;const {pose,flip}=w,sit=sits(pose),a=sit?.44:0,d=sit?w.s.d:0,[X,Y]=P(w.u+DIR[d][0]*a,w.v+DIR[d][1]*a);g.save();g.translate(X,Y-(sit?9*(1-A.ease(w.mix)):0));if(!sit){g.fillStyle='rgba(70,35,50,.2)';g.beginPath();g.ellipse(0,0,34,15,0,0,7);g.fill();}g.scale(.654*(w.walk?.72+.28*A.ease(w.turn):1),.654);A.person(g,look,{pose,flip,t,seed:w.seed,step:w.step,walk:w.walk||0,dir:w.stride||[154,79],work:q.work});g.restore();}
 // 빛: 창밖 하늘색, 바닥에 떨어지는 햇살, 밤의 등
 function lights(){L=A.light();const n=Math.round(L.ms/6e4)+'|'+sized+'|'+(o.busy?.()?1:0)+(A.pic(room())?1:0);if(n===lit)return;const src=A.pic(room());if(!src)return;lit=n;back??=A.sheet(1,1);over??=A.sheet(1,1);for(const c of [back,over]){c.width=cv.width;c.height=cv.height;}
  const b=back.getContext('2d'),k=scale*dpr,set=q=>q.setTransform(k,0,0,k,0,-top*k);set(b);b.imageSmoothingQuality='high';b.drawImage(src,0,0,iw(),ih());const win=(info.rooms.windows[shell(kind)]||[]).filter(w=>kind!=='sec'||!w[0]);
  {const m=A.pic(`g_${shell(kind)}.png`);if(m){const c=A.sheet(iw()/2,ih()/2),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(m,0,0,c.width,c.height);const D=q.getImageData(0,0,c.width,c.height),d=D.data;for(let i=0;i<d.length;i+=4){d[i+3]=d[i];}q.putImageData(D,0,0);q.globalCompositeOperation='source-in';const s=q.createLinearGradient(0,c.height*.1,0,c.height*.5);s.addColorStop(0,A.css(L.top));s.addColorStop(1,A.css(L.low));q.fillStyle=s;q.fillRect(0,0,c.width,c.height);b.globalAlpha=.42+.5*L.night+.2*Math.max(0,1-Math.abs(L.el)/8);b.globalAlpha=Math.min(.92,b.globalAlpha);b.drawImage(c,0,0,iw(),ih());b.globalAlpha=1;}else lit='';}
  const q=over.getContext('2d');set(q);
  // 방 왼쪽 벽은 동쪽, 오른쪽 벽은 남쪽을 봄. 오전에는 왼쪽 창, 낮에는 오른쪽 창으로 해가 듦
  if(L.el>1.5){const cot=1/Math.tan(Math.max(L.el,9)*Math.PI/180),floor=/find|tech/.test(kind)?4.95:6.12,clip=(p,a,lo)=>{const out=[];p.forEach((c,i)=>{const d=p[(i+1)%p.length],in1=lo?c[a]>=0:c[a]<=floor,in2=lo?d[a]>=0:d[a]<=floor,e=lo?0:floor;if(in1)out.push(c);if(in1!==in2){const t=(e-c[a])/(d[a]-c[a]);out.push([lerp(c[0],d[0],t),lerp(c[1],d[1],t)]);}});return out;};
   for(const [w,x0,x1,z0,z1] of win){const into=w?L.south:L.east,side=w?-L.east:-L.south;if(into<.12)continue;const at=(x,z)=>{const e=z*cot;return w?[x-L.east*e,L.south*e]:[L.east*e,x-(-L.south)*e];};let p=[at(x0,z1),at(x1,z1),at(x1,z0),at(x0,z0)];for(const [a,lo] of [[0,1],[0,0],[1,1],[1,0]])if(p.length)p=clip(p,a,lo);const a=L.power*Math.min(1,into*1.6);
    if(p.length>2){b.save();b.globalCompositeOperation='soft-light';b.filter=`blur(${1.2*k}px)`;b.globalAlpha=.85*a;b.fillStyle=A.css(L.beam);b.beginPath();p.forEach(([u,s],i)=>i?b.lineTo(...P(u,s)):b.moveTo(...P(u,s)));b.closePath();b.fill();b.globalCompositeOperation='lighter';b.globalAlpha=.1*a;b.fill();b.restore();
     const f=(x,z)=>w?P(x,0,z):P(0,x,z);q.save();q.globalCompositeOperation='lighter';q.filter=`blur(${3*k}px)`;const [gx,gy]=f((x0+x1)/2,z1),[ex,ey]=P(...p[0]),l=q.createLinearGradient(gx,gy,ex,ey);l.addColorStop(0,`rgba(${L.beam.map(Math.round).join()},${.15*a})`);l.addColorStop(1,`rgba(${L.beam.map(Math.round).join()},0)`);q.fillStyle=l;q.beginPath();[f(x0,z1),f(x1,z1),P(...at(x1,z0).map(c=>Math.max(0,Math.min(6.1,c)))),P(...at(x0,z0).map(c=>Math.max(0,Math.min(6.1,c))))].forEach((c,i)=>i?q.lineTo(...c):q.moveTo(...c));q.closePath();q.fill();q.restore();}}}
  if(L.night>.05){q.save();q.globalCompositeOperation='lighter';const pool=(x,y,r,a,c='255,196,112')=>{const l=q.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(${c},${a*L.night})`);l.addColorStop(1,`rgba(${c},0)`);q.fillStyle=l;q.fillRect(x-r,y-r,2*r,2*r);};if(o.busy?.()){q.save();const [x,y]=P(3.1,3.1);q.translate(x,y);q.scale(1,.6);pool(0,0,760,.3,'255,214,150');q.restore();}for(const it of plan.built)if(it.glow){const [x,y]=P(...it.glow);pool(x,y,250,.34);pool(x,y,46,.4,'255,236,190');}q.restore();}
  q.save();q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-in';q.drawImage(back,0,0);q.restore();}
 const room=()=>`room_${shell(kind)}.webp`,unit=(s)=>{const a=s[0],b=s[1],c=s[3];g.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);};
 function screenArt(k,t,p){const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};if(k==='chart'){let y=.6;for(let i=0;i<20;i++){const j=i+Math.floor(t*.6),d=Math.sin(j*1.7)*.06+Math.sin(j*.43)*.05-.004;R(.05+i*.046,Math.min(y,y+d),.028,Math.abs(d)+.02,d<0?'#e2604f':'#5d9bd0');R(.062+i*.046,Math.min(y,y+d)-.05,.006,Math.abs(d)+.11,d<0?'#e2604f':'#5d9bd0');y=Math.max(.25,Math.min(.75,y+d*.7));R(.05+i*.046,.93-.1*Math.abs(Math.sin(j*2.1)),.028,.1*Math.abs(Math.sin(j*2.1)),'#6c757d');}}
  else if(k==='list')for(let i=0;i<8;i++){const y=.08+i*.112,h=(i+Math.floor(t*.5))%8===0;R(.05,y,.9,.09,h?'#39444c':'#2b3036');R(.08,y+.03,.2+(i*37%5)*.03,.03,'#c9d0d4');R(.5,y+.03,.14,.03,i%3?'#e2604f':'#5d9bd0');R(.72,y+.025,.2*(.4+(i*53%6)/10),.04,'#d6a03a');}
  else if(k==='bars'){[.5,.72,.38,.6,.82,.55].forEach((h,i)=>R(.08+i*.15,.9-h*.8,.09,h*.8,['#c5503f','#d6a03a','#5d86a6'][i%3]));R(.05,.9,.9,.012,'#8d969c');}
  else if(k==='gauge'){for(const [x,c,a] of [[.2,'#8aa78a',.6],[.5,'#d6a03a',.8],[.8,'#c5503f',.35]]){g.save();g.translate(x,.5);g.scale(.12,.26);g.lineWidth=.28;g.strokeStyle='#3b4249';g.beginPath();g.arc(0,0,1,Math.PI*.8,Math.PI*2.2);g.stroke();g.strokeStyle=c;g.beginPath();g.arc(0,0,1,Math.PI*.8,Math.PI*(.8+1.4*(a+Math.sin(t*.5+x*9)*.05)));g.stroke();g.restore();}R(.08,.86,.84,.03,'#6c757d');}
  else if(k==='book')for(let i=0;i<8;i++){const y=.06+i*.112,w=.12+.3*Math.abs(Math.sin(i*1.9+Math.floor(t*1.2)*.7));R(.5-w,y,w,.08,i<4?'#355a76':'#1f2a33');R(.5,y,i<4?.02:w,.08,i<4?'#1f2a33':'#7a3a34');R(.46,y+.025,.08,.03,'#e9e3d6');}
  else if(k==='scan'){const s=o.board?.()||{};if(s.phase==='scan'){R(.1,.46,.8,.12,'#3a4248');R(.1,.46,.8*(s.progress||0),.12,'#8aa78a');}else for(let i=0;i<5;i++)R(.1,.14+i*.16,[.62,.44,.7,.5,.36][i],.05,s.phase==='grade'?'#d0d0d0':['#c5503f','#8d969c','#d6a03a','#8d969c','#5d86a6'][i]);}
  else{const off=t*(p||.6);for(let i=0;i<7;i++)R(.08,.1+i*.125,.2+.6*Math.abs(Math.sin(i*2.3+Math.floor(off+i*.37)*1.7)),.05,['#8fc7ad','#c9d0d4','#e2b45b','#c9d0d4'][i%4]);}}
 function draw(t){lights();if(!back)return;const k=scale*dpr;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.drawImage(back,0,0);g.setTransform(k,0,0,k,0,-top*k);const ids=o.ids(),busy=ids.filter(id=>who[id]&&!who[id].gone&&!o.goal(id).hide);
  const bare=o.bare?.(),list=[...plan.built.filter(i=>i.c).map(i=>[i.key,()=>{g.drawImage(i.c,i.x,i.y,i.c.width/k,i.c.height/k);
    for(const [s,b] of i.boards){g.save();unit([s(.02,.03),s(.98,.03),0,s(.02,.97)]);screenArt(b,t);g.restore();}
    if(i.screens.length){const w=busy.find(id=>{const d=plan.desks[ids.indexOf(id)];return d&&o.goal(id).at==='desk'&&!who[id].route&&Math.abs(d.u-DIR[d.d][0]*-.62-i.at0)<.05&&Math.abs(d.v-DIR[d.d][1]*-.62-i.at1)<.05;}),on=w&&o.goal(w).work;i.screens.forEach((s,n)=>{if(!w)return;g.save();unit(s);if(on)screenArt(n%2?'chart':'',t+n*3,1.6);else{g.fillStyle='#39434c';g.fillRect(0,0,1,1);g.fillStyle='#c5503f';g.fillRect(.4,.4,.2,.2);}g.restore();});}
    for(const [x,y,n] of i.leds){g.fillStyle=(Math.floor(t*2.3)+n)%7<4?['#8ed0a4','#e2b45b','#e2604f'][n%3]:'#5a5257';g.beginPath();g.arc(x,y,3,0,7);g.fill();}
    for(const s of i.clocks){const n=i.clockZone??=plan.built.filter(q=>q.clocks.length).indexOf(i),h=new Date(L.ms+[9,0,-5][n]*36e5),a=(h.getUTCHours()%12+h.getUTCMinutes()/60)/12*6.283,m=h.getUTCMinutes()/60*6.283;g.save();unit([s(0,0),s(1,0),0,s(0,1)]);g.translate(.5,.5);g.fillStyle='#fbf7ee';g.strokeStyle=A.INK;g.lineWidth=.07;g.beginPath();g.arc(0,0,.46,0,7);g.fill();g.stroke();g.lineCap='round';for(const [r,l] of [[a,.22],[m,.34]]){g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(r)*l,-Math.cos(r)*l);g.stroke();}g.restore();}}]),
   ...busy.map(id=>[who[id].u+who[id].v+(poseOf(who[id].s)==='sit'&&!who[id].route?.12:0),()=>draw1(who[id],id,t)])];
  list.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());
  if(FRONT[kind]){g.save();g.beginPath();FRONT[kind].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.clip();g.setTransform(1,0,0,1,0,0);g.drawImage(back,0,0);g.restore();}
  // 하루의 색을 전체에 입히고 햇살과 등불을 얹음
  g.setTransform(1,0,0,1,0,0);g.save();g.globalCompositeOperation='source-atop';const lamp=o.busy?.()?.45:.12,[r,gg,b]=L.tint.map((c,i)=>lerp(c,[255,236,208][i],lamp*L.night));if(r+gg+b<760){const d=1-(r*.3+gg*.59+b*.11)/255;g.fillStyle=`rgba(${Math.round(r*.45)},${Math.round(gg*.4)},${Math.round(b*.55)},${Math.min(.62,d*1.05)})`;g.fillRect(0,0,cv.width,cv.height);}g.restore();g.globalCompositeOperation='lighter';g.drawImage(over,0,0);g.globalCompositeOperation='source-over';
  // 이름과 말풍선은 화면 크기에 맞춰
  g.setTransform(dpr,0,0,dpr,0,-top*scale*dpr);g.textAlign='center';if(!bare)for(const over1 of [0,1])for(const id of busy){const w=who[id],q=o.goal(id),[x,y]=head(w),ny=y-9;if(!over1){if(q.plain)continue;const nm=[...o.name(id)].slice(0,5).join('');g.font='12px Chewy,Jua,"Noto Sans KR",sans-serif';const tw=g.measureText(nm).width+12;g.fillStyle='rgba(107,36,39,.86)';g.beginPath();g.roundRect(x-tw/2,ny-9,tw,16,8);g.fill();g.fillStyle='#fff6e6';g.fillText(nm,x,ny+3.5);continue;}
   const bb=q.bubble;if(bb&&!w.route){const by=ny-29;g.fillStyle='#fffaf0';g.strokeStyle=A.INK;g.lineWidth=1.6;g.beginPath();g.roundRect(x-16,by-1,32,17,8);g.fill();g.stroke();if(bb==='work'){for(let i=0;i<3;i++){g.fillStyle=A.INK;g.globalAlpha=still.matches?1:.3+.7*Math.max(0,Math.sin(t*5-i*.9));g.beginPath();g.arc(x-8+i*8,by+7.5,2.4,0,7);g.fill();}g.globalAlpha=1;}else if(bb==='ask'){g.fillStyle='#b8860b';g.font='14px Chewy,sans-serif';g.fillText('!',x,by+12.5);}else{g.fillStyle=BUB[bb]||BUB.none;g.font='11px Jua,sans-serif';g.fillText(bb==='none'?'—':bb,x,by+11.5);}}}
  o.moved?.(id=>{const w=who[id];if(!w)return {x:W/2,y:40};const [x,y]=head(w);return {x,y:y-(bare?4:24)-top*scale,still:!w.route&&!w.next,gone:w.gone};});}
 const head=w=>{const sit=sits(w.pose),[X,Y]=P(w.u,w.v,sit?1.36:1.78);return [X*scale,Y*scale];};
 function show(n){const now=performance.now();if(!seen||!cv.clientWidth)return;if(n&&!moving&&(n+turn)%(o.bare?.()&&!o.ids().some(id=>o.goal(id).work)?12:4))return;const dt=Math.min(.09,(now-last)/1e3||.016);last=now;if(!size())return;moving=false;o.ids().forEach((id,i)=>move(id,i,dt));for(const it of plan.built)if(it.at0===undefined&&it.foot){it.at0=(it.foot[0]+it.foot[1])/2;it.at1=(it.foot[2]+it.foot[3])/2;}draw((now-born)/1e3);}
 const wake=()=>{if(!seen||document.hidden)return;shows.add(show);if(still.matches)show(0);start();};
 new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;if(seen){last=performance.now();wake();}else shows.delete(show);}).observe(cv);document.addEventListener('visibilitychange',wake);
 cv.who=e=>{if(!plan)return null;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top+top*scale;return o.ids().filter(id=>who[id]&&!who[id].gone&&!o.goal(id).hide).map(id=>{const [a,b]=head(who[id]);return {id,dx:Math.abs(a-x),dy:y-b,z:who[id].u+who[id].v};}).filter(q=>q.dx<Math.max(16,42*scale)&&q.dy>-22&&q.dy<Math.max(48,190*scale)).sort((a,b)=>b.z-a.z||a.dx-b.dx)[0]?.id||null;};
 cv.addEventListener('mousemove',e=>{cv.style.cursor=cv.who(e)?'pointer':'';});
 return {wake,at:(u,w)=>{const [x,y]=P(u,w,.7);return [x*scale,(y-top)*scale];},look:()=>plan?Object.fromEntries(o.ids().filter(id=>who[id]).map(id=>{const q=o.goal(id),[x,y]=head(who[id]);return [id,{x,y:y+60*scale-top*scale,at:q.at==='out'?'desk':q.at,bubble:q.bubble,still:!who[id].route&&!who[id].next&&who[id].to===keyOf(q),gone:who[id].gone,pose:who[id].pose,flip:who[id].flip,u:who[id].u,v:who[id].v,walk:!!who[id].route}];})):null};}
// office.js 와 같은 입구 두 개
function create(h,plan){const cv=h.canvas,A=root.PartisanArt,ALL=h.team.map(m=>m.id),of=Object.fromEntries(h.team.map(m=>[m.id,m])),SEAT={lead:0,chart:1,flow:2,scout:3,risk:4,sec:5};let st={waiting:{}},goal=plan(st);
 const s=stage(cv,{ids:()=>ALL,kind:()=>'meet',goal:id=>{const q=goal[id];return !q||q.at==='desk'?{at:'out',bubble:'',work:false}:q.at==='seat'?{...q,slot:SEAT[id]}:q;},look:id=>A.look(id),name:id=>h.name(of[id]),moved:h.moved,board:()=>st,busy:()=>!!st.meeting||!!st.talk});
 cv.addEventListener('click',e=>{const id=cv.who(e);if(id){h.open(id);return;}const r=cv.getBoundingClientRect(),[x,y]=s.at(4.2,3.3);if(Math.hypot(e.clientX-r.left-x,(e.clientY-r.top-y)*1.6)<cv.clientWidth*.16)h.table();});// 자기 방에 있는 사람은 여기 그리지 않지만 상태는 그대로 알림
 cv.look=()=>{const l=s.look();if(l)for(const id in l)l[id].bubble=goal[id]?.bubble||'';return l;};
 return {looks(){s.wake();},set(n){st=n;goal=plan(st);s.wake();}};}
function room(h){const cv=h.canvas,A=root.PartisanArt;let st={people:[],kind:h.kind,tall:h.tall};const of=id=>st.people.find(p=>p.id===id);
 const s=stage(cv,{ids:()=>st.people.map(p=>p.id),kind:()=>st.kind,desks:()=>st.people.filter(p=>!p.visit).length,bare:()=>st.bare,moved:h.moved,tall:()=>st.tall!==false,goal:id=>{const p=of(id);return p.away||p.out?{at:'out',bubble:'',work:false}:{at:p.visit?'visit':st.meeting||st.rest?'seat':'desk',...(p.slot!=null?{slot:p.slot}:{}),bubble:p.work?'work':'',work:p.work};},look:id=>A.look(id),name:id=>of(id).name,busy:()=>st.meeting||st.people.some(p=>p.work)||!!st.rest&&st.people.length>0});
 if(h.open)cv.addEventListener('click',e=>{const id=cv.who(e);if(id)h.open(id);});cv.room=()=>({...st,people:st.people.map(p=>({id:p.id,name:p.name,work:p.work,...(p.away?{away:true}:{}),...(p.out?{out:true}:{}),...(p.visit?{visit:true}:{})})),look:s.look()});
 return {set(n){st={...st,...n};s.wake();}};}
return {PLAN:planOf,KINDS:Object.keys(PLAN),DIR,route,create,room};
});
