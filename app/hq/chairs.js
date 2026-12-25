/* 새 사옥 — 따로 움직이는 의자.
   바퀴 의자 · 회의 의자 · 토넷 · 높은 의자는 가구 덩어리에서 떼어 하나씩 자리와 방향을 가짐(SL). 앉는 차례:
   의자를 제 쪽으로 돌려 빼기 → 등지고 서기 → 팔걸이를 짚고 앉기 → 발로 밀어 책상으로 들어가기. 일어설 때는 거꾸로, 그 뒤 도로 넣거나 조금 빼 둔 채 감 */
'use strict';
/* arm 팔걸이가 벌어진 폭, top 팔걸이 윗면, back 등받이 맨 위 [높이, 앞뒤]. slide 가 없는 높은 의자는 그대로 두고 사람만 그 위에서 돎 */
const ROLL={aeron:{arm:.295,top:.695,back:[1.09,-.28],slide:1},alu:{arm:.26,top:.69,back:[.985,-.282],slide:1},tonet:{back:[.86,-.283],slide:1},stool:{}},SL=new Map(),CH={};
const poseOf=i=>SL.get(i.id)||i,poseAt=i=>{const p=poseOf(i);return{x:X(p.x),z:Z(p.z),a:p.a}};
/* 같은 색의 같은 의자는 한 번에 그림 */
function chairs(lv,list,fade){const G=new THREE.Group(),by={};G.name='chairs';for(const i of list)(by[sortOf(i)]??=[]).push(i);const f=a=>new THREE.BufferAttribute(a,3),mk=m=>{if(!fade)return m;m=dup(m);m.transparent=true;m.userData.base=m.opacity;fade.push(m);return m};CH[lv]={};
  for(const[t,L]of Object.entries(by)){const s=shape(L[0].t),q=new THREE.BufferGeometry();q.setAttribute('position',f(s.p));q.setAttribute('normal',f(s.n));q.setAttribute('color',f(hued(L[0])));const M=[[q,mk(flat)],[q,INKM,'ink']];if(s.l.length)M.push([stroke(s.l,lineM).geometry,mk(lineM),'line']);
    const m=M.map(([g,m,n])=>{const o=new THREE.InstancedMesh(g,m,L.length);o.frustumCulled=false;if(n){o.name=n;if(n==='line')o.renderOrder=3}else o.castShadow=o.receiveShadow=true;G.add(o);return o});/* 자리 값은 하나를 함께 씀: 따로 두면 그림자를 그린 바로 다음 장면에서 몸이 테두리보다 한 박자 늦음 */for(const o of m)o.instanceMatrix=m[0].instanceMatrix;CH[lv][t]={m:m[0],ids:L.map(i=>i.id)};for(const i of L)setChair(i,poseOf(i))}
  return G}
const CM=new THREE.Matrix4();
function setChair(i,p){const c=CH[i.hm?'h':i.lv]?.[sortOf(i)],n=c?c.ids.indexOf(i.id):-1;if(n<0)return;CM.makeRotationY(p.a).setPosition(X(p.x),0,Z(p.z));c.m.setMatrixAt(n,CM);c.m.instanceMatrix.needsUpdate=true}
function moveChair(i,p){if(p)SL.set(i.id,p);else SL.delete(i.id);if(!ROLL[i.t].slide)return;setChair(i,p||i);if(!p)renderer.shadowMap.needsUpdate=true}
const E3=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},turn_=a=>Math.atan2(Math.sin(a),Math.cos(a)),mixP=(p,q,u)=>({x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u,a:p.a+turn_(q.a-p.a)*u});
/* 의자 곁에서 설 자리: 책상 반대쪽 가운데 걸어온 쪽에서 가까운 곳 */
function beside_(i,from,ok){const L=[];for(const th of[130,-130,155,-155,180,95,-95]){const a=i.a+th*deg,D=ROLL[i.t].slide?.9:.7,p=near(i.lv,i.x+Math.sin(a)*D,i.z+Math.cos(a)*D,.36);if(!p)continue;const e=Math.hypot(p[0]-i.x,p[1]-i.z);if(e<.55||e>1.16||Math.abs(turn_(Math.atan2(p[0]-i.x,p[1]-i.z)-i.a))<1.1)continue;const d=Math.hypot(p[0]-from[0],p[1]-from[1])+(e<.7?3:0)+(Math.abs(th)<100?1.5:0);L.push([d,p])}L.sort((a,b)=>a[0]-b[0]);for(const[,p]of L)if(!ok||ok(p))return p;return null}
/* 사람과 의자 사이(GAP): 의자를 다루며 돌아설 때 발과 바퀴가 닿지 않는 거리 */const GAP=.6,/* 뺀 자리: 책상에서 똑바로 뒤로 물러난 곳에서 사람 쪽을 봄 */outPose=(i,p)=>{const c=Math.sin(i.a),d=Math.cos(i.a),u=p[0]-i.x,v=p[1]-i.z,b=-(u*c+v*d),r=v*c-u*d,R=Math.abs(r),on=ROLL[i.t].slide,B=on?Math.max(.14,Math.min(.5,R<GAP?b-Math.sqrt(GAP*GAP-R*R):b)):0,L=on&&R>GAP?Math.min(.3,R-GAP)*Math.sign(r):0,x=i.x-c*B-d*L,z=i.z-d*B+c*L;return{x,z,a:Math.atan2(p[0]-x,p[1]-z)}};
/* 의자가 들어가는 길: 뺀 자리에서 먼저 책상 쪽으로 돌고, 그다음 똑바로 들어감. 뺄 때는 거꾸로 */const glide=(o,h,r)=>{const p=mixP(o,h,E3((r-.3)/.7)),on=o.x!==h.x||o.z!==h.z;p.a=o.a+turn_(h.a-o.a)*E3(on?r/.66:(r-.28)/.6);return p};
/* 빼 놓은 의자도 비켜 지나감 */const out_=me=>SL.size?[...SL].flatMap(([id,p])=>{const i=byId(id);return i&&ROLL[i.t].slide&&me.cs?.i!==i&&me.push_?.i!==i&&Math.hypot(p.x-i.x,p.z-i.z)>.12?[{v:0,sitK:0,g:{position:{x:X(p.x),y:floorY(i.lv)+.012,z:Z(p.z)},rotation:{y:0}}}]:[]}):[];
Object.assign(Person.prototype,{
  /* k: 의자를 뺀 만큼, r: 책상으로 들어간 만큼 */
  takeChair(i,now){this.cs=null;if(!ROLL[i.t])return;if(now){moveChair(i);return}this.cs={i,from:poseOf(i),out:outPose(i,this.where()),k:0,r:0}},
  freeChair(){if(!this.cs)return;moveChair(this.cs.i);this.cs=null},
  leaveChair(){let c=this.cs;if(!c){const i=this.seat&&byId(this.seat.id);if(!i||!ROLL[i.t])return false;c=this.cs={i}}/* 나갈 수 있는 쪽으로 일어섬: 의자와 화분 사이의 막힌 구석에 서지 않게 */const p=this.solo?this.exit:beside_(c.i,this.where(),q=>trip(c.i.lv,q,4,[11,40]))||beside_(c.i,this.where());if(!p){this.freeChair();return false}c.out=outPose(c.i,p);c.from=c.i;c.k=c.r=1;c.up=true;this.a0=c.out.a;return true},
  /* 앉는 정도(sitK)가 움직일 방향을 돌려줌: 0 이면 의자를 다루는 중 */
  scoot(dt){const c=this.cs,g=this.g,q=(this.hurry?1.35:1)*dt,face=a=>this.veer(turn_(a-g.rotation.y),q,4.2,2.5),roll_=.9+.32*Math.abs(turn_(c.out.a-c.i.a));
    if(byId(c.i.id)!==c.i||!this.seat&&!c.up||this.seat&&this.seat.id!==c.i.id){this.freeChair();return this.mode==='sit'?1:-1}
    if(this.mode==='sit'){if(c.k<1){if(face(c.out.a+Math.PI)<.5||c.k>0){c.k=Math.min(1,c.k+q/.95);moveChair(c.i,glide(c.out,c.from,1-c.k));if(c.k===1)renderer.shadowMap.needsUpdate=true}return 0}
      const S_=this.seatAt()||this.sn;if(this.sitK<1){if(this.sitK<=0){if(!this.slip(S_,S_.A,q))return 0;this.a0=g.rotation.y}return 1}
      if(c.r<1&&(!S_.ring||this.rg>=1.5)){c.r=Math.min(1,c.r+q/roll_);moveChair(c.i,c.r<1?glide(c.out,c.i,c.r):null)}if(c.r>=1)this.cs=null;return 1}
    if(c.r>0){if(this.rg>1.5)return 0;c.r=Math.max(0,c.r-q/roll_);moveChair(c.i,glide(c.out,c.i,c.r));return 0}if(this.sitK>=1&&!this.planted(this.seatAt()||this.sn)&&(this.wt_=(this.wt_||0)+dt)<2.5)return 0;if(this.sitK>0)return -1;
    /* 앉았던 의자는 늘 제자리에 도로 넣고 감: 빼 둔 의자를 다른 사람이 뚫고 지나가지 않게 */if(c.k===1&&!this.slip({...poseAt(c.i),lv:c.i.lv},GAP,q,c.out.a+Math.PI))return 0;c.k=Math.max(0,c.k-q/.95);moveChair(c.i,c.k?glide(c.out,c.i,1-c.k):null);if(!c.k)this.cs=null;return -1},
  /* 의자를 잡은 손: 등받이 맨 위를 쥐고, 팔이 닿는 동안만 따라감 */
  tug(dt){const c=this.cs,B=c&&ROLL[c.i.t].back,ease=q=>this.tg=(this.tg||0)+(q-(this.tg||0))*Math.min(1,dt*8);if(!B){ease(0);if(c)c.hw=null;return}const on=this.sitK<=0&&c.k<1&&(c.k>0||c.up),p=poseOf(c.i),me=this.g.position,y=floorY(c.i.lv),s=Math.sin(p.a),o=Math.cos(p.a),at_=x=>V(X(p.x)+x*o+B[1]*s,y+B[0],Z(p.z)-x*s+B[1]*o),q=at_(c.hx??=[-.13,0,.13].sort((a,b)=>at_(a).distanceTo(me)-at_(b).distanceTo(me))[0]),h=q.clone().sub(me);h.y=0;h.normalize();
    const a=this.g.rotation.y,n=(q.x-me.x)*-Math.cos(a)+(q.z-me.z)*Math.sin(a)>-.02?0:1,k=this.hn*this.k,W=q.addScaledVector(h,-.035*k);W.y+=.036*k;c.hw=W;c.hn=c.hn??n;const w=ease(on&&this.arm[c.hn][0].getWorldPosition(V()).distanceTo(c.hw)<(this.a1+this.a2)*this.k+.17&&this.dir(1,0,0).dot(h)>.2&&s*h.x+o*h.z>.6?1:0);if(w<.02){c.hn=c.hx=null;return}
    this.chest.rotation.x+=.24*w;this.head.rotation.x+=.12*w;this.hold2(c.hn,c.hw,w,V(this.arm[c.hn][2]*.55,-1,-.35),'edge');this.aim(c.hn,h.clone().add(V(0,-.12,0)),V(0,-1,0).addScaledVector(h,-.12),w)}});
