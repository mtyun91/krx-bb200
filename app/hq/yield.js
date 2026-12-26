/* 새 사옥 — 비켜 주기.
   서 있는 사람과 여럿이 모인 자리는 길을 고를 때부터 돌아가고, 가는 길에 누가 멈춰 서면 닿기 전에 길을 고침.
   좁은 곳에서 마주 오면 넓은 쪽에 있는 사람이(같으면 아랫사람이) 옆으로 비켜서서 먼저 보내고, 지나간 뒤에 감 */
'use strict';
const RANK={boss:9,lead:8,value:7,risk:7,hunt:6,audit:6,chart:5,chief:4,past:2,trend:1},order_=p=>(RANK[p.id]??3)+folk.indexOf(p)*.01,gap_=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/* 길을 고를 때 돌아갈 곳: [x, z, 반지름, 더하는 값] */
STILL=(lv,from)=>{const L=[];for(const o of folk){if(o.away||o.hid||o.path&&!o.pass_?.here||o.sitK>.6||o.lvNow()!==lv)continue;const w=o.where();if(gap_(w,from)>.35)L.push([...w,.95,6])}for(const R of STAGES)if(R.crowd&&R.spot.lv===lv&&!R.live.some(p=>gap_(p.where(),from)<.35))L.push([...R.spot.m,1.75,5]);if(dog.g&&dog.lv===lv&&!dog.path&&gap_(dog.at,from)>.35)L.push([...dog.at,.6,4]);return L};
/* 지금 자리에서 길을 따라 s 만큼 간 곳, 그 길과 어떤 자리의 거리 */
const ahead=(p,s)=>{let[x,z]=p.where();for(let i=p.i;i<p.path?.length;i++){const q=p.path[i],d=Math.hypot(q[0]-x,q[1]-z);if(d>=s)return[x+(q[0]-x)/d*s,z+(q[1]-z)/d*s];s-=d;[x,z]=q}return[x,z]},
  offLine=(p,q,s)=>{let[x,z]=p.where(),m=9;/* 서 있는 사람에게는 길이 없음 */for(let i=p.i;i<p.path?.length&&s>0;i++){const n=p.path[i],l=Math.hypot(n[0]-x,n[1]-z)||1e-6,u=[(n[0]-x)/l,(n[1]-z)/l],t=K_((q[0]-x)*u[0]+(q[1]-z)*u[1],0,Math.min(l,s));m=Math.min(m,Math.hypot(q[0]-x-u[0]*t,q[1]-z-u[1]*t));s-=l;[x,z]=n}return m};
const onStairs=(l,w)=>l!==4&&w[0]>13.7&&w[0]<17.2&&w[1]<6.2;
Object.assign(Person.prototype,{
  replan(){const G=this.goal_;if(!G||this.midway()!=null)return false;const r=trip(this.lvNow(),this.where(),...G);if(!r)return false;this.path=r;this.i=Math.min(1,r.length-1);return true},
  /* 앞 3 m 를 살핌 */
  heed(dt){if(this.v>.5)this.held=0;if(this.give_||(this.look_=(this.look_??rnd()*.4)-dt)>0)return;this.look_=.35;if(this.solo||this.ghost>0||this.hush>0)return;const l=this.lvNow(),w=this.where(),P=this.path,end=P[P.length-1];if(onStairs(l,w))return;
    for(const o of folk){if(o===this||o===this.along||o===this.pal||o===this.host||o.away||o.hid||o.sitK>.6||o.lvNow()!==l||this.tale&&o.tale===this.tale||this.pass_&&o.pass_===this.pass_)continue;const q=o.where(),d=gap_(q,w);if(d>3.6||d<.75)continue;
      /* 갈 자리에 누가 서 있음: 한가히 서 있으면 그 사람이 비켜 주고, 무엇을 하는 중이면 조금 떨어져 기다림 */
      if(!o.path&&gap_(q,end)<.58&&d<2.4&&!o.give_){if(['idle','phone','stretch','read'].includes(o.mode)&&!o.tale&&!o.tk&&!o.pal&&!o.guest&&!o.todo?.length&&o.budge(this,end,l))return;if(d<1.35&&(this.held=(this.held||0)+1)<36){this.pause_=NOW+.45;return}continue}
      if(!o.path||o.give_||o.pass_?.here){if(gap_(q,end)>1.25&&!(this.turned_>NOW)&&offLine(this,q,3.2)<.58){this.turned_=NOW+3;this.replan();return}continue}
      if(o.solo||o.ghost>0||/* 문 앞에서 내가 나오기를 기다리는 사람에게는 비켜서지 않고 먼저 지나감 */o.dw>.05&&gates.some(g=>g.who===this)||Math.cos(o.g.rotation.y-this.g.rotation.y)>-.25)continue;let b=9,s_=0,m=w;for(let s=0;s<2.7;s+=.2){const p=ahead(this,s),n=ahead(o,s),e=gap_(p,n);if(e<b){b=e;s_=s;m=[(p[0]+n[0])/2,(p[1]+n[1])/2]}}
      if(b>.6||s_<.3||onStairs(l,m)||room(l,...m)>.66)continue;const A=room(l,...w)<.5,B=room(l,...q)<.5;if(A!==B?A:order_(this)>order_(o))continue;const s=this.berth(o,l,w);if(s){this.give_={o,q:s,t:0};return}}},
  /* 서 있던 사람이 한두 걸음 비켜 주고 하던 것을 이어 함 */
  budge(o,end,l){const w=this.where(),L=[];for(const r of[.6,.85,1.15,1.5])for(let k=0;k<12;k++){const q=[w[0]+Math.sin(k*.5236)*r,w[1]+Math.cos(k*.5236)*r];if(room(l,...q)<.32||gap_(q,end)<.8||offLine(o,q,3)<.72||!sees(l,w,q)||!airy(l,q,[this],.62))continue;L.push([r+Math.abs(turn_(Math.atan2(q[0]-w[0],q[1]-w[1])-this.g.rotation.y))*.12,q])}if(!L.length)return false;const m=this.mode,t=this.left,s=this.spot;L.sort((a,b)=>a[0]-b[0]);return this.goTo(l,L[0][1],()=>{this.stay(m,null,Math.max(t,3));this.spot=s;this.greet={o,t:1.2}})},
  /* 비켜설 자리: 가까우면서 저쪽 길에서 어깨너비보다 떨어진 곳 */
  berth(o,l,w){let best=null,bs=1e9;for(const r of[0,.3,.5,.75,1,1.3])for(let k=0;k<(r?12:1);k++){const q=[w[0]+Math.sin(k*.5236)*r,w[1]+Math.cos(k*.5236)*r];if(room(l,...q)<.32)continue;const f=offLine(o,q,5);if(f<.72||r&&!sees(l,w,q)||!airy(l,q,[this,o],.6))continue;const c=r+Math.max(0,.95-f)*.7;if(c<bs){bs=c;best=q}}return best},
  /* 비켜선 동안. true 면 서 있음 */
  aside(dt){const G=this.give_,o=G.o,g=this.g,w=this.where(),q=o.where(),b=o.g.rotation.y,d=gap_(w,q);G.t+=dt;this.far=0;
    if(!o.path||o.away||o.lvNow()!==this.lvNow()||d>4.4||G.t>7||(w[0]-q[0])*Math.sin(b)+(w[1]-q[1])*Math.cos(b)<-.2){this.give_=null;this.look_=.7;this.replan();return false}
    const e=gap_(w,G.q);if(e>.55&&G.t<3)return false;/* 가까우면 몸을 돌리지 않고 옆걸음으로 */const go=e>.03&&G.t<3;if(go){const k=Math.min(1,dt*.55/e);g.position.x+=(G.q[0]-w[0])*k;g.position.z+=(G.q[1]-w[1])*k}
    this.v+=((go?.3:0)-this.v)*Math.min(1,dt*7);const a=turn_(Math.atan2(q[0]-w[0],q[1]-w[1])-g.rotation.y);this.w+=((Math.abs(a)>.6?K_(a*1.3,-1,1):0)-this.w)*Math.min(1,dt*4);g.rotation.y+=this.w*dt;if(!G.hi&&d<2.2){G.hi=1;if(this.id!=='boss'&&chatty(this,true)&&chatty(o)&&rnd()<.6)openPass({a:this,b:o,L:[lineOf_(MEET.way[0],this),...(o.id==='boss'?[]:[lineOf_(MEET.way[1],o)])],slow:1});else{if(!this.greet)this.greet={o,t:1.4};if(!o.greet)o.greet={o:this,t:1.2}}}return true}
});
