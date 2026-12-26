/* 새 사옥 — 의자를 아무 데나 놓아도 됨.
   책상에서 떨어져 있는 책상 의자는 쓰러 온 사람이 등받이를 잡고 책상까지 밀고 가서 앉음. 빈 책상이 가까이 없으면 그 자리에서 쉬는 의자로 씀.
   옮긴 자리는 배치에 그대로 저장되어 다음에도 책상 앞에 있음 */
'use strict';
const slots_=lv=>items.filter(d=>d.lv===lv&&T[d.t].desk).flatMap(d=>chairsOf(d.t).map(c=>spin(c,d.x,d.z,d.a))),slotted=(i,S=slots_(i.lv))=>S.some(q=>Math.hypot(q.x-i.x,q.z-i.z)<.16&&Math.cos(q.a-i.a)>.97),owned=i=>folk.some(p=>p.home===i.id);
/* 이 의자가 들어갈 빈 책상 자리. 제 주인이 있는 의자는 멀리 있어도 찾아가고, 나머지는 한 걸음 반 안쪽만 */
function deskPlace(i,S=slots_(i.lv)){let b=null,bd=owned(i)?8:1.3;for(const q of S){const d=Math.hypot(q.x-i.x,q.z-i.z);if(d>=bd||items.some(o=>o!==i&&o.lv===i.lv&&T[o.t].chair&&Math.hypot(o.x-q.x,o.z-q.z)<.5))continue;bd=d;b=q}return b}
const astray=(i,S)=>{if(!i||!T[i.t].chair||!ROLL[i.t]?.slide)return null;S??=slots_(i.lv);return slotted(i,S)?null:deskPlace(i,S)},
  strays=lv=>{const S=slots_(lv);return items.filter(i=>i.lv===lv&&T[i.t].chair&&astray(i,S))};
/* 책상에 딸리지 않고, 누구의 자리도 회의 탁자 의자도 아닌 바퀴 의자는 아무나 앉아 쉼 */
const freeSeat=i=>ROLL[i.t]?.slide&&(T[i.t].chair||i.t==='alu')&&!owned(i)&&!folk.some(p=>p.chairAt===i.id)&&!slotted(i)&&!deskPlace(i)&&!items.some(d=>{if(d.lv!==i.lv||d.t!=='meet')return false;const q=spin({x:i.x-d.x,z:i.z-d.z},0,0,-d.a);return Math.abs(q.x)<T.meet.w/2+1&&Math.abs(q.z)<T.meet.d/2+1});
/* 의자의 제자리를 책상 앞으로 바꿈. 보이는 의자는 아직 놓여 있던 그대로 */
function settleTo(i,s){const o=poseOf(i);SL.set(i.id,{x:o.x,z:o.z,a:o.a});i.x=s.x;i.z=s.z;i.a=s.a;regrid(i.lv)}
const PUSH=.62,stored=()=>{store.set('items',{v:LAY,up:8,list:items});outward('items')};
Object.assign(Person.prototype,{
  /* 떨어진 의자 곁으로 가서 잡고 책상 앞까지 밀고 감. seat 가 있으면 거기 앉고, 없으면 책상에 넣어 둠 */
  do_tidy(i,s,seat){const o=poseOf(i),l=i.lv,me=this.where(),end=near(l,s.x-Math.sin(s.a)*1,s.z-Math.cos(s.a)*1,.4);if(!end||Math.hypot(end[0]-s.x,end[1]-s.z)>1.5)return false;const L=[];for(let k=0;k<12;k++){const th=k*30-180,a=o.a+th*deg,p=near(l,o.x+Math.sin(a)*.78,o.z+Math.cos(a)*.78,.3);if(p&&Math.hypot(p[0]-o.x,p[1]-o.z)>.55)L.push([Math.hypot(p[0]-me[0],p[1]-me[1])*.25+Math.hypot(p[0]-end[0],p[1]-end[1])+(180-Math.abs(th))*.003,p])}
    L.sort((a,b)=>a[0]-b[0]);const p=L.find(([,p])=>trip(l,p,l,end))?.[1];if(!p||!this.goTo(l,p,()=>{this.want=null;const q=poseOf(i);if(byId(i.id)!==i||taken({id:i.id,n:0},this)||Math.hypot(q.x-o.x,q.z-o.z)>.1)return this.stay('idle',null,.5);const w=this.where();this.want=seat||{id:i.id,n:0};this.push_={i,s,end,seat,o:{x:q.x,z:q.z,a:q.a},k:0,st:0};settleTo(i,s);this.stay('push',Math.atan2(q.x-w[0],q.z-w[1]),99)}))return false;this.want=seat||{id:i.id,n:0};return true},
  /* 미는 사람 앞에 있는 의자의 자리: 등받이가 사람 쪽 */
  ahead_(){const w=this.where(),a=this.g.rotation.y;return{x:w[0]+Math.sin(a)*PUSH,z:w[1]+Math.cos(a)*PUSH,a}},
  shove(dt){const c=this.push_,g=this.g;if(!c){if(this.pk_>0)this.pk_=Math.max(0,this.pk_-dt*4);return}const i=c.i,here=byId(i.id)===i,follow=()=>{const p=poseOf(i),h=this.ahead_(),q=Math.min(1,dt*10);moveChair(i,{x:p.x+(h.x-p.x)*q,z:p.z+(h.z-p.z)*q,a:p.a+turn_(h.a-p.a)*q})};
    /* 불려 가거나 배치를 바꾸면 의자를 그 자리에 두고 감 */if(!here||!SL.has(i.id)||this.away||(c.st===1?this.mode!=='walk':this.mode!=='push')){this.push_=null;this.want=null;if(here){const p=poseOf(i);Object.assign(i,{x:p.x,z:p.z,a:p.a});moveChair(i);regrid(i.lv);stored()}return}
    if(c.st===0){if(this.pk_>.6){c.k=Math.min(1,c.k+dt/(.55+.35*Math.abs(turn_(g.rotation.y-c.o.a))));const p=mixP(c.o,this.ahead_(),E3(c.k)),w=this.where(),d=Math.hypot(p.x-w[0],p.z-w[1])||1,m=Math.max(1,(PUSH-.03)/d);/* 돌리는 동안에도 다리에 닿지 않게 */moveChair(i,{x:w[0]+(p.x-w[0])*m,z:w[1]+(p.z-w[1])*m,a:p.a})}if(c.k===1){c.st=1;if(!this.goTo(i.lv,c.end,()=>{c.st=2;this.stay('push',c.s.a,99)})){c.st=3;this.mode='idle';this.left=.5}else this.want=c.seat||{id:i.id,n:0}}}
    else if(c.st===1)follow();
    else if(!c.from){follow();if(Math.abs(turn_(c.s.a-g.rotation.y))<.1||(c.w=(c.w||0)+dt)>2.5){stored();if(c.seat){/* 그대로 돌려서 앉음 */this.push_=null;this.want=null;if(this.sitOn(c.seat))this.left=c.seat.id===this.home?this.spell():14+rnd()*22;else this.stay('idle',null,.5);return}c.from={...poseOf(i)};c.g0=[g.position.x,g.position.z];c.r=0}}
    else{c.r=Math.min(1,c.r+dt/1.2);const e=E3(c.r);g.position.x=c.g0[0]+(X(c.s.x-Math.sin(c.s.a)*PUSH)-c.g0[0])*e;g.position.z=c.g0[1]+(Z(c.s.z-Math.cos(c.s.a)*PUSH)-c.g0[1])*e;moveChair(i,mixP(c.from,c.s,e));if(c.r===1){moveChair(i);this.push_=null;this.want=null;this.stay('idle',null,.6)}}
    /* 등받이 맨 위를 두 손으로 쥠 */const B=ROLL[i.t].back,p=poseOf(i),y=floorY(i.lv),s=Math.sin(p.a),o=Math.cos(p.a),k=this.hn*this.k,h=this.dir(1,0,0),on=h.x*s+h.z*o>.35||c.st===0;this.pk_=K_((this.pk_||0)+(on?dt*3:-dt*4),0,1);const e=smooth(0,1,this.pk_);this.chest.rotation.x+=.16*e;this.head.rotation.x+=.08*e;this.g.updateMatrixWorld(true);
    for(const n of[0,1]){const x=n?-.14:.14,W=V(X(p.x)-x*o+B[1]*s,y+B[0]+.036*k,Z(p.z)+x*s+B[1]*o).addScaledVector(h,-.035*k),d=this.arm[n][0].getWorldPosition(V()).distanceTo(W),r=(this.a1+this.a2)*this.k+.15,v=e*(1-smooth(r,r+.16,d));if(v<.02)continue;this.hold2(n,W,v,V(this.arm[n][2]*.6,-1,-.3),'edge');this.aim(n,h.clone().add(V(0,-.12,0)),V(0,-1,0).addScaledVector(h,-.12),v)}},
  /* 지나다 비뚤게 놓인 의자를 보면 넣어 둠 */
  do_neat(){const L=strays(this.lvNow()).filter(i=>!owned(i)&&!taken({id:i.id,n:0},this)&&!SL.has(i.id)&&!folk.some(p=>p.push_?.i===i||p.cs?.i===i));if(!L.length)return false;const i=L[rnd()*L.length|0];return this.do_tidy(i,deskPlace(i))}
});
{const s0=Person.prototype.toSeat;Person.prototype.toSeat=function(seat){const i=byId(seat.id);if(i&&!this.solo&&mode!=='items'&&T[i.t].chair&&!taken(seat,this)&&!SL.has(i.id)){const s=astray(i);if(s){/* 한 뼘쯤 비뚤어진 것은 앉으면서 바로 잡고, 더 멀면 밀고 옴 */if(Math.hypot(s.x-i.x,s.z-i.z)<.42&&Math.cos(s.a-i.a)>.7){settleTo(i,s);stored()}else if(this.do_tidy(i,s,seat))return true}}return s0.call(this,seat)}}
