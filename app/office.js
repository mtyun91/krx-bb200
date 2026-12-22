/* 직원 사무실 — 직원이 실제로 하는 일만 움직임으로 보여 줌. 회의면 회의 탁자, 검색 중이면 자리에서 모니터, 승인할 교훈이 있으면 화면 오른쪽 앞.
   쉬는 동안의 산책은 장식이며 말풍선을 띄우지 않음. 화면에 안 보이면 멈춤 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanOffice=api;})(globalThis,function(){
'use strict';
const H=92,WALL=30,IDS=['scout','chart','flow','risk','lead'],ALL=[...IDS,'sec'];
// 자리 배치 (도트 단위). 좁은 화면도 같은 배치를 좁혀 씀
function layout(W){const step=Math.max(19,Math.min(46,W*.54/5)),x0=Math.max(11,step*.6),table=Math.round(Math.max(x0+step*4+36,W*.72)),right=Math.round(W-Math.max(15,W*.06));
 const desk={},seat={},wait={};IDS.forEach((id,i)=>{desk[id]={x:Math.round(x0+step*i),y:54};});
 const s=Math.min(17,Math.max(13,W*.04));seat.chart={x:table-s,y:51};seat.lead={x:table,y:51};seat.flow={x:table+s,y:51};seat.scout={x:table-s*.6,y:76};seat.risk={x:table+s*.6,y:76};
 seat.sec={x:Math.round(table+s*1.8),y:76};
 ALL.forEach(id=>{wait[id]=k=>({x:right-20-k*14,y:80});});
 desk.sec={x:right,y:54};
 return {W,desk,seat,wait,table,board:{x:Math.round(x0+step*4),y:42}};}
// 지금 상태 → 직원마다 있을 곳과 말풍선. st: {meeting:{busy:[],said:{}}|null, phase:''|'scan'|'grade', waiting:{id:n}}
function plan(st){const out={};let k=0;for(const id of ALL){const m=st.meeting;
  if((!m||id==='sec')&&st.talk?.id===id)out[id]={at:'wait',slot:k++,bubble:st.talk.busy?'work':'',work:!!st.talk.busy};
  else if(m&&(id!=='sec'||m.sec))out[id]={at:'seat',bubble:m.busy.includes(id)?'work':id in m.said?m.said[id]||'none':'',work:m.busy.includes(id)};
  else if(id==='scout'&&st.waiting?.scout)out[id]={at:'wait',slot:k++,bubble:'ask',work:false};
  else if(st.phase==='scan'&&id==='scout')out[id]={at:'desk',bubble:'work',work:true};
  else if(st.phase==='grade'&&id==='lead')out[id]={at:'board',bubble:'work',work:true};
  else if(st.waiting?.[id])out[id]={at:'wait',slot:k++,bubble:'ask',work:false};
  else{const w=!!st.working?.includes(id);out[id]={at:'desk',bubble:w?'work':'',work:w};}}
 return out;}
const COLOR={찬성:'#e0484f',반대:'#4a86e8',중립:'#8b8b8b',none:'#555'};
// h: {canvas, team:[{id}], pixels:m=>[[x,y,색]], name:m=>글, open:id=>{}}
function create(h){
 const cv=h.canvas,g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)'),px=Object.fromEntries(h.team.map(m=>[m.id,h.pixels(m)])),who={};
 let L=null,scale=2,dpr=1,st={meeting:null,phase:'',waiting:{},progress:0,night:false,talk:null},goal=plan(st),raf=0,last=0,frame=0,seen=false;
 const spot=id=>{const p=goal[id];return p.at==='seat'?L.seat[id]:p.at==='board'?L.board:p.at==='wait'?L.wait[id](p.slot):L.desk[id];};
 function size(){const w=cv.clientWidth;if(!w)return false;const s=w>=1100?3:2,d=devicePixelRatio||1,W=Math.floor(w/s);if(L&&L.W===W&&scale===s&&dpr===d)return true;
  scale=s;dpr=d;L=layout(W);cv.style.height=H*s+'px';cv.width=Math.round(w*d);cv.height=Math.round(H*s*d);for(const id of ALL){const p=spot(id);who[id]={x:p.x,y:p.y,path:[],walk:false,left:false,to:'',idle:80+Math.random()*300};who[id].to=key(id);}return true;}
 const key=id=>{const p=goal[id];return p.at+(p.slot??'');};
 // 책상과 탁자를 지나지 않도록 통로로 돌아감
 function route(w,p){const lane=66;w.path=Math.abs(w.x-p.x)<2?[p]:[{x:w.x,y:lane},{x:p.x,y:lane},p];}
 function step(){for(const id of ALL){const w=who[id],k=key(id);if(w.to!==k){w.to=k;route(w,spot(id));}
   if(still.matches){const p=spot(id);w.x=p.x;w.y=p.y;w.path=[];w.walk=false;continue;}
   if(!w.path.length&&goal[id].at==='desk'&&!goal[id].work&&!st.steady&&--w.idle<0){w.idle=250+Math.random()*500;const home=L.desk[id],x=id==='sec'?home.x-6-Math.random()*8:Math.max(8,Math.min(L.table-34,home.x+(Math.random()-.5)*50));w.path=[{x:home.x,y:66},{x,y:66},{x,y:66,rest:25},{x:home.x,y:66},{...home}];}
   const p=w.path[0];w.walk=false;if(!p)continue;const dx=p.x-w.x,dy=p.y-w.y,d=Math.hypot(dx,dy);
   if(d<=1.6){w.x=p.x;w.y=p.y;if(p.rest>0)p.rest--;else w.path.shift();continue;}
   w.x+=dx/d*1.6;w.y+=dy/d*1.6;w.walk=true;if(Math.abs(dx)>.5)w.left=dx<0;}}
 const box=(x,y,w,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,b);};
 function person(id){const w=who[id],x=Math.round(w.x)-6,y=Math.round(w.y)-14,odd=w.walk&&frame%4<2,bob=!w.walk&&goal[id].work&&frame%6<3?1:0;box(x+2,y+13,8,1,'#050505');
  for(const [a,b,c] of px[id]){if(w.walk&&b===13&&(odd?a<6:a>=6))continue;box(x+(w.left?11-a:a),y+b+(b<12?bob:0),1,1,c);}}
 function deskAt(p,on){const x=p.x,y=p.y;box(x-9,y-3,18,2,'#57402b');box(x-9,y-1,18,5,'#3a2b1e');box(x-9,y+4,2,3,'#241b13');box(x+7,y+4,2,3,'#241b13');
  box(x+1,y-9,7,5,'#2b2b2b');box(x+2,y-8,5,3,on?frame%4<2?'#3fbf8f':'#2f9d75':'#101010');box(x+4,y-4,1,1,'#2b2b2b');}
 function bubble(id){const b=goal[id].bubble,w=who[id];if(!b||w.path.length)return;const x=Math.round(w.x),y=Math.round(w.y)-(w.y>70?23:26);box(x-6,y,12,7,'#dcdcdc');box(x-1,y+7,2,1,'#dcdcdc');
  if(b==='work'){const n=still.matches?3:Math.floor(frame/4)%4;for(let i=0;i<n;i++)box(x-4+i*3,y+3,2,2,'#222');}else if(b==='ask'){box(x-1,y+1,2,3,'#b8860b');box(x-1,y+5,2,1,'#b8860b');}else{const c=COLOR[b]||COLOR.none;if(b==='찬성'||b==='반대')for(let i=0;i<4;i++)box(x-1-i,y+(b==='찬성'?1+i:4-i),2+i*2,1,c);else box(x-4,y+3,8,2,c);}}
 function draw(){g.setTransform(scale*dpr,0,0,scale*dpr,0,0);const W=L.W+1;box(0,0,W,WALL,'#121212');box(0,WALL,W,H-WALL,'#080808');box(0,WALL,W,1,'#2c2c2c');for(let y=WALL+12;y<H;y+=12)box(0,y,W,1,'#0e0e0e');
  for(let x=10;x<W-24;x+=44){if(Math.abs(x+11-L.board.x)<28)continue;box(x,6,22,15,'#2c2c2c');box(x+1,7,20,13,st.night?'#050505':'#5b6469');box(x+10,7,1,13,'#2c2c2c');if(st.night){box(x+4,10,1,1,'#777');box(x+15,13,1,1,'#555');}}
  const b=L.board.x-13;box(b,5,26,17,'#3a3a3a');box(b+1,6,24,15,'#060606');if(st.phase==='scan'){box(b+3,12,20,3,'#222');box(b+3,12,Math.round(20*st.progress),3,'#3fbf8f');}else for(let i=0;i<3;i++)box(b+4,9+i*4,[15,10,18][i],1,st.phase==='grade'?'#9a9a9a':'#303030');
  const order=[...ALL.map(id=>({y:who[id].y,f:()=>person(id)})),...ALL.map(id=>({y:L.desk[id].y+1,f:()=>deskAt(L.desk[id],goal[id].work&&goal[id].at==='desk')})),
   {y:62,f:()=>{const s=Math.min(26,Math.round(L.W*.055)+12);box(L.table-s,52,s*2,8,'#57402b');box(L.table-s,60,s*2,3,'#3a2b1e');box(L.table-s+2,63,2,3,'#241b13');box(L.table+s-4,63,2,3,'#241b13');}}];
  order.sort((a,b)=>a.y-b.y).forEach(o=>o.f());ALL.forEach(bubble);
  h.moved?.(id=>({x:who[id].x*scale,y:(who[id].y-(goal[id].bubble?26:17))*scale}));
  g.setTransform(dpr,0,0,dpr,0,0);g.font='10px "Nanum Gothic Coding",Consolas,monospace';g.textAlign='center';g.fillStyle='#a9a9a9';
  for(const m of h.team){const w=who[m.id];g.fillText([...h.name(m)].slice(0,4).join(''),Math.round(w.x)*scale,w.y>70?(Math.round(w.y)+1)*scale+9:(Math.round(w.y)-15)*scale-1);}}
 function loop(t){raf=0;if(!seen||document.hidden||!cv.clientWidth)return;if(t-last>=80){last=t;frame++;if(size()){step();draw();}}if(!still.matches)raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf&&seen&&!document.hidden)raf=requestAnimationFrame(loop);};
 new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;go();}).observe(cv);document.addEventListener('visibilitychange',go);addEventListener('resize',()=>{last=0;go();});
 const hit=e=>{if(!L)return null;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale;return ALL.map(id=>({id,d:Math.abs(who[id].x-x)+Math.abs(who[id].y-9-y)/1.5})).filter(o=>o.d<11).sort((a,b)=>a.d-b.d)[0]?.id||null;};
 cv.addEventListener('click',e=>{const id=hit(e);if(id)h.open(id);else if(L){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale;if(Math.abs(x-L.table)<28&&y>50&&y<68)h.table();}});cv.addEventListener('mousemove',e=>{cv.style.cursor=hit(e)?'pointer':'';});
 cv.look=()=>L?Object.fromEntries(ALL.map(id=>[id,{x:who[id].x*scale,y:(who[id].y-7)*scale,at:goal[id].at,bubble:goal[id].bubble,still:!who[id].path.length&&who[id].to===key(id)}])):null;   // 시험에서 자리를 확인
 return {set(s){st={...st,...s};goal=plan(st);last=0;go();}};
}
return {IDS,ALL,layout,plan,create};
});
