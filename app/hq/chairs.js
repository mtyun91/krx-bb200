/* 새 사옥 — 따로 움직이는 의자.
   바퀴 의자 · 회의 의자 · 토넷 · 높은 의자는 가구 덩어리에서 떼어 하나씩 자리와 방향을 가짐(SL). 앉는 차례:
   의자를 제 쪽으로 돌려 빼기 → 등지고 서기 → 팔걸이를 짚고 앉기 → 발로 밀어 책상으로 들어가기. 일어설 때는 거꾸로, 그 뒤 도로 넣거나 조금 빼 둔 채 감 */
'use strict';
const ROLL={aeron:{arm:.295,slide:1},alu:{arm:.26,slide:1},tonet:{slide:1},stool:{slide:0}},SL=new Map(),CH={};
const poseOf=i=>SL.get(i.id)||i;
/* 같은 의자는 한 번에 그림 */
function chairs(lv,list,fade){const G=new THREE.Group(),by={};G.name='chairs';for(const i of list)(by[i.t]??=[]).push(i);const f=a=>new THREE.BufferAttribute(a,3),mk=m=>{if(!fade)return m;m=dup(m);m.transparent=true;m.userData.base=m.opacity;fade.push(m);return m};CH[lv]={};
  for(const[t,L]of Object.entries(by)){const s=shape(t),q=new THREE.BufferGeometry();q.setAttribute('position',f(s.p));q.setAttribute('normal',f(s.n));q.setAttribute('color',f(s.c));const M=[[q,mk(flat)],[q,INKM,'ink']];if(s.l.length)M.push([stroke(s.l,lineM).geometry,mk(lineM),'line']);
    const m=M.map(([g,m,n])=>{const o=new THREE.InstancedMesh(g,m,L.length);o.frustumCulled=false;if(n){o.name=n;if(n==='line')o.renderOrder=3}else o.castShadow=o.receiveShadow=true;G.add(o);return o});CH[lv][t]={m,ids:L.map(i=>i.id)};for(const i of L)setChair(i,poseOf(i))}
  return G}
const CM=new THREE.Matrix4();
function setChair(i,p){const c=CH[i.lv]?.[i.t],n=c?c.ids.indexOf(i.id):-1;if(n<0)return;CM.makeRotationY(p.a).setPosition(X(p.x),0,Z(p.z));for(const m of c.m){m.setMatrixAt(n,CM);m.instanceMatrix.needsUpdate=true}}
function moveChair(i,p){if(p)SL.set(i.id,p);else SL.delete(i.id);setChair(i,p||i);if(!p)renderer.shadowMap.needsUpdate=true}
const E3=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},turn_=a=>Math.atan2(Math.sin(a),Math.cos(a)),mixP=(p,q,u)=>({x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u,a:p.a+turn_(q.a-p.a)*u});
/* 의자 곁에서 설 자리: 책상 반대쪽 가운데 걸어온 쪽에서 가까운 곳 */
function beside_(i,from){let b=null,bd=1e9;for(const th of[95,-95,130,-130,180]){const a=i.a+th*deg,D=ROLL[i.t].slide?.82:.64,p=near(i.lv,i.x+Math.sin(a)*D,i.z+Math.cos(a)*D,.36);if(!p)continue;const e=Math.hypot(p[0]-i.x,p[1]-i.z);if(e<.55||e>1.12||Math.abs(turn_(Math.atan2(p[0]-i.x,p[1]-i.z)-i.a))<1.1)continue;const d=Math.hypot(p[0]-from[0],p[1]-from[1]);if(d<bd){bd=d;b=p}}return b}
const outPose=(i,p)=>{const a=Math.atan2(p[0]-i.x,p[1]-i.z),D=Math.hypot(p[0]-i.x,p[1]-i.z),s=ROLL[i.t].slide?Math.max(.1,Math.min(.5,D-.5)):0;return{x:i.x+Math.sin(a)*s,z:i.z+Math.cos(a)*s,a}};
Object.assign(Person.prototype,{
  /* k: 의자를 뺀 만큼, r: 책상으로 들어간 만큼 */
  takeChair(i,now){this.cs=null;if(this.solo||!ROLL[i.t])return;if(now){moveChair(i);return}this.cs={i,from:poseOf(i),out:outPose(i,this.where()),k:0,r:0}},
  freeChair(){if(!this.cs)return;moveChair(this.cs.i);this.cs=null},
  leaveChair(){let c=this.cs;if(!c){const i=!this.solo&&this.seat&&byId(this.seat.id);if(!i||!ROLL[i.t])return false;c=this.cs={i}}const p=beside_(c.i,this.where());if(!p){this.freeChair();return false}c.out=outPose(c.i,p);c.from=c.i;c.k=c.r=1;c.tidy=rnd()<.3+.3*this.tr.tidy;c.up=true;this.stand=[X(p[0]),Z(p[1])];this.a0=c.out.a;return true},
  /* 앉는 정도(sitK)가 움직일 방향을 돌려줌: 0 이면 의자를 다루는 중 */
  scoot(dt){const c=this.cs,g=this.g,q=(this.hurry?1.35:1)*dt,face=a=>{const d=turn_(a-g.rotation.y);g.rotation.y+=Math.max(-4.4*dt,Math.min(4.4*dt,d*Math.min(1,dt*8)));this.w=0;return Math.abs(d)};
    if(byId(c.i.id)!==c.i||!this.seat&&!c.up||this.seat&&this.seat.id!==c.i.id){this.freeChair();return this.mode==='sit'?1:-1}
    if(this.mode==='sit'){if(c.k<1){if(face(c.out.a+Math.PI)<.5||c.k>0){c.k=Math.min(1,c.k+q/.95);moveChair(c.i,mixP(c.from,c.out,E3(c.k)));if(c.k===1)renderer.shadowMap.needsUpdate=true}return 0}
      if(this.sitK<1){if(this.sitK<=0){if(face(c.out.a)>.2)return 0;this.a0=g.rotation.y;this.stand=[g.position.x,g.position.z]}return 1}
      if(c.r<1){c.r=Math.min(1,c.r+q/1.25);moveChair(c.i,c.r<1?mixP(c.out,c.i,E3(c.r)):null)}if(c.r>=1)this.cs=null;return 1}
    if(c.r>0){c.r=Math.max(0,c.r-q/1.25);moveChair(c.i,mixP(c.out,c.i,E3(c.r)));return 0}if(this.sitK>0)return -1;
    if(!c.tidy){this.cs=null;renderer.shadowMap.needsUpdate=true;return -1}if(c.k===1&&face(c.out.a+Math.PI)>.4)return 0;c.k=Math.max(0,c.k-q/.95);moveChair(c.i,c.k?mixP(c.i,c.out,E3(c.k)):null);if(!c.k)this.cs=null;return -1},
  /* 의자를 잡은 손: 등받이와 팔걸이 가운데 가까운 곳 */
  tug(dt){const c=this.cs,on=c&&this.sitK<=0&&c.k<1&&(c.k>0||c.up);this.tg=(this.tg||0)+((on?1:0)-(this.tg||0))*Math.min(1,dt*9);if(this.tg<.02||!c)return;const p=poseOf(c.i),me=this.g.position,y=floorY(c.i.lv),arm=ROLL[c.i.t].arm||.2,L=[[0,.92,-.27],[arm,.68,.02],[-arm,.68,.02],[.2,.86,-.25],[-.2,.86,-.25]].map(([x,h,z])=>V(X(p.x)+x*Math.cos(p.a)+z*Math.sin(p.a),y+(ROLL[c.i.t].slide?h:.84),Z(p.z)-x*Math.sin(p.a)+z*Math.cos(p.a))).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z));
    this.chest.rotation.x+=.26*this.tg;this.head.rotation.x+=.2*this.tg;const a=this.g.rotation.y,r=(L[0].x-me.x)*-Math.cos(a)+(L[0].z-me.z)*Math.sin(a),n=r>0?0:1;this.hold(n,L[0],this.tg,.5)}});
