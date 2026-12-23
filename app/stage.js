/* 프로필에서 움직이는 직원 — 고른 한 명만 그림. 일할 때는 책상에 앉아 있고, 말할 때는 입을 움직이고, 일이 없을 때는 걷고 쉼 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStage=api;})(globalThis,function(){
'use strict';
// 자리(u,v)는 미터. 책상은 왼쪽 위, 서는 곳은 오른쪽 아래
const DESK=[0,0],SPOT=[2.15,.3],DOOR=[3.6,.35],W=300,H=210,REST=[['phone',7],['cup',7],['',4],['cup',5],['phone',6]];
/* 차례 하나: {at:자리, sit, prop, sec}. state: work 일하는 중, say 말하는 중, idle */
function next(state,n){if(state==='say')return {at:SPOT,sec:4};if(state==='work')return {at:DESK,sit:n%3===2?'type':'sit',work:true,sec:9};if(n%4===2)return {at:DESK,sit:'sit',sec:8};const [prop,sec]=REST[n%REST.length];return {at:SPOT,prop,sec};}
const where=(a,b,x)=>[a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x];
/* o:{state(id):'work'|'say'|'idle'} */
function create(o){const A=globalThis.PartisanArt,P=globalThis.PartisanPlan,F=globalThis.PartisanFurniture,HS=globalThis.PartisanHouse,still=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
 let c=null,id='',at=[...DOOR],go=null,act=null,n=0,since=0,last=0,step=0,pose={pose:'stand',flip:true},fade=1,raf=0,mode='',party=0;
 const ax=()=>P.floorOf(2).ax,px=(u,v)=>{const a=ax();return [a.u[0]*u+a.v[0]*v,a.u[1]*u+a.v[1]*v];},Z=1.02;let set=null;
 const room=()=>{if(set)return set;const a={...ax(),o:[0,0]},k=2,b=(it,z=0)=>F.build(it,a,k,z);try{set={desk:b(['desk',.72,0,0,{w:1.3,k:'blue',chair:'black'}]),mac:b(['imac',.72,0,0,{c:'blue'}],.72),coffee:null};}catch(_){set={desk:[],mac:[]};}return set;};
 function start(next){act=next;since=0;const d=Math.hypot(at[0]-act.at[0],at[1]-act.at[1]);go=d>.05&&!still?{from:at,d,m:0}:null;if(!go)at=[...act.at];if(act.sit)fade=go?1:0;}
 function draw(t){const g=c.getContext('2d'),dpr=Math.min(2,globalThis.devicePixelRatio||1);if(c.width!==W*dpr){c.width=W*dpr;c.height=H*dpr;}g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const wall=g.createLinearGradient(0,0,0,H);wall.addColorStop(0,'#f4efe6');wall.addColorStop(1,'#e9dfcf');g.fillStyle=wall;g.fillRect(0,0,W,H);g.translate(84,112);g.scale(Z,Z);
  const R=room(),part=l=>{for(const p of l)g.drawImage(p.c,p.x,p.y,p.w,p.h);},sit=!go&&act.sit,k=ax().z/123*.654,look=A.look(id);if(!look)return;
  const man=()=>{const [x,y]=px(...at),front=sit==='sit',lift=sit?-2:0;g.save();g.translate(x,y+lift);if(!sit){g.fillStyle='rgba(70,35,50,.2)';g.beginPath();g.ellipse(0,0,18,8,0,0,7);g.fill();}g.scale(k,k);const s=px((act.at[0]-at[0])||1,(act.at[1]-at[1])||0),m=Math.hypot((act.at[0]-at[0])||1,(act.at[1]-at[1])||0);
   A.person(g,look,{pose:sit?front?'sit':'type':go?pose.pose:'talk',flip:sit?false:go?pose.flip:false,t,seed:id.length,step,walk:go?1:0,dir:[s[0]/m/k,s[1]/m/k],work:sit&&!!act.work,prop:go||sit?'':act.prop,...(mode==='say'&&!go?{lip:[1,2,1,3,0,4,1,2,0][Math.floor(t*6.5)%9],nod:Math.sin(t*.9)>.6}:{})});g.restore();};
  const behind=sit||at[0]<.5;if(behind){part(R.desk.slice(0,R.chair||0));man();part(R.desk);part(R.mac);}else{part(R.desk);part(R.mac);man();}
  // 레벨이 오르거나 보상을 받으면 색종이
  const p=t-party;if(p<4){g.setTransform(dpr,0,0,dpr,0,0);for(let i=0;i<46;i++){const e=p-(i%9)*.12;if(e<0)continue;const x=(i*67)%W+Math.sin(e*3+i)*9,y=-8+e*(58+i%5*13);if(y>H)continue;g.save();g.translate(x,y);g.rotate(e*4+i);g.fillStyle=['#e0a64a','#d95f4b','#3f8f78','#4b77c9','#c96a9b'][i%5];g.fillRect(-3,-2*Math.abs(Math.cos(e*6+i))-.5,6,4*Math.abs(Math.cos(e*6+i))+1);g.restore();}}}
 function frame(now){raf=0;if(!c?.isConnected)return;if(!document.hidden&&c.getClientRects().length){const dt=Math.min(.1,(now-last)/1e3||0);if(now-last>30){last=now;tick(dt);draw(now/1e3);}}if(!still)raf=requestAnimationFrame(frame);}
 function tick(dt){const s=o.state(id);if(s!==mode){mode=s;n=0;start(next(mode,n));}if(go){const v=1.15,m=Math.min(go.d,go.m+v*dt);step+=(m-go.m)/(2*A.STRIDE/.58);go.m=m;at=where(go.from,act.at,m/go.d);const [x,y]=px(act.at[0]-go.from[0],act.at[1]-go.from[1]);pose=HS.facing(x,y,pose);if(m>=go.d)go=null;return;}since+=dt;if(since>act.sec)start(next(mode,++n));}
 return {show(canvas,who){if(!A?.on()||!P||!F){canvas.hidden=true;return;}if(c===canvas&&id===who)return;if(id!==who){id=who;at=[...DOOR];mode='';n=0;pose={pose:'stand',flip:true};}c=canvas;last=0;if(!mode){mode=o.state(id);if(still){act=next(mode,0);at=[...act.at];}else start(next(mode,0));}draw(performance.now()/1e3);if(!raf)raf=requestAnimationFrame(frame);},cheer(x){if(x===id)party=performance.now()/1e3;},look:()=>({id,at,mode,go:!!go,act})};}
return {next,create,W,H};
});
