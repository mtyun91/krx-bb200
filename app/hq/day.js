/* 새 사옥 — 진짜 하루.
   출근하면 가방과 외투를 제 캐비닛에 넣고 일하고, 퇴근하거나 추운 날 나갈 때는 다시 꺼내 입음.
   점심에는 나가서 먹고 오거나 냉장고에서 꺼내 앉아서 먹음. 화장실은 사람마다 하루에 정해진 때에만 가고, 칸 안은 그리지 않음.
   시각은 모두 서울의 지금 시각. 화면 속 움직임일 뿐이고 저장하지 않음 */
'use strict';
Object.assign(USING,{stow:'가방과 외투를 넣는 중',gear:'나갈 채비 하는 중'});
Object.assign(HOWS,{stow:['grip','grip'],gear:['grip','grip']});
Object.assign(MODES,{wc:'잠깐 자리 비움'});
Object.assign(USEFEEL,{stow:'rest',gear:'rest'});

/* ── 캐비닛 ── 여덟 칸씩 두 줄. 칸마다 임자가 있음. 문은 오른쪽 경첩 */
const LK={w:.34,y:[.2,1.06],h:.84,z:.24,leaf:.33,wide:1.85,grip:[.66,.34],hook:.62,rack:.106,shelf:.7,bag:-.064},/* 서류 꽂이의 바닥. 아랫줄은 무릎을 굽히지 않아도 되게 높이 닮 */rackY=s=>LK.y[s<8?1:0]+(s<8?0:.34);
const lockX=s=>(s%8-3.5)*LK.w,lockY=s=>LK.y[s<8?1:0];
function lockLeaf(o,x,y,z,s,i){const C=hueAt(i,'#c6a377'),h=LK.grip[s<8?1:0];o.box(LK.leaf,LK.h-.014,.018,x,y+.004,z,hueAt(i,'#f8f7f2'));for(const e of[-1,1])o.rod(x-.123,y+h+e*.055,z+.008,x-.123,y+h+e*.055,z+.036,.006,C);o.rod(x-.123,y+h-.075,z+.036,x-.123,y+h+.075,z+.036,.008,C);o.box(.114,.036,.004,x+.02,y+LK.h-.115,z+.0105,'#e9e4d8',0,0,0)}
def('locker','캐비닛',0,2.78,.5,1.95,b=>{const o=at(b,0,0,0),W_='#f3f1ea',IN_='#e2dccf';o.box(2.66,.12,.4,0,0,-.03,'#c9c3b6');o.box(2.74,.06,.47,0,.12,-.01,W_);o.box(2.78,.035,.5,0,1.915,0,W_);o.box(2.72,1.75,.015,0,.17,-.235,IN_);o.box(2.72,.02,.45,0,LK.y[0]-.02,-.01,IN_);o.box(2.72,.02,.45,0,LK.y[1]-.02,-.01,IN_);for(let k=0;k<9;k++)k%8?o.box(.012,1.735,.46,(k-4)*LK.w,.18,-.01,IN_):o.box(.03,1.735,.485,(k-4)*LK.w+(k?.008:-.008),.18,-.0005,W_);
  for(let s=0;s<16;s++){o.rod(lockX(s)-.12,lockY(s)+LK.hook+.05,.02,lockX(s)+.12,lockY(s)+LK.hook+.05,.02,.006,'#a9afac');/* 왼쪽 벽의 서류 꽂이와 윗선반 */o.box(.005,.17,.25,lockX(s)-LK.rack-.022,rackY(s)-.002,.02,W_);if(s>7)o.box(.04,.005,.25,lockX(s)-LK.rack-.042,rackY(s)-.006,.02,W_);o.box(.326,.012,.235,lockX(s),lockY(s)+LK.shelf,-.108,W_);if(!F.live)lockLeaf(o,lockX(s),lockY(s),LK.z,s)}},{way:'stow'});
const NEW7=[['locker',13.495,8.2,-90,1]];
function more7(){NEW7.forEach(([t,x,z,a,lv],n)=>{if(items.some(i=>i.t===t))return;const i={t,x,z,a:a*deg,lv,id:'up7_'+n};if(free(i))items.push(i)})}
/* 윗줄은 허리를 굽히기 힘든 윗사람부터 */
const HIGH=['boss','chief','lead','risk','value','hunt','audit','chart'];
/* 칸의 임자: 캐비닛에 적어 둔 대로(own: 칸 차례로 이은 직원 id). 적힌 곳이 없는 사람은 정해 둔 차례대로 빈 칸을 가짐 */
let LKS_='',LKM_=new Map();
function lockMap(){const L=items.filter(i=>i.t==='locker'),sg=L.map(i=>i.id+(i.own||'')).join('|')+'|'+folk.map(q=>q.id).join();if(sg===LKS_&&[...LKM_.values()].every(c=>L.includes(c.i)))return LKM_;LKS_=sg;LKM_=new Map();if(!L.length)return LKM_;
  const used=new Set(),put=(q,i,s)=>{LKM_.set(q.id,{i,s,x:lockX(s)});used.add(i.id+'/'+s)},rest=folk.filter(q=>!HIGH.includes(q.id)),N=L.length*16;for(const i of L)(i.own||'').split(',').forEach((id,s)=>{const q=s<16&&id&&folk.find(o=>o.id===id);if(q&&!LKM_.has(id))put(q,i,s)});
  for(const q of folk)if(!LKM_.has(q.id)){const h=HIGH.indexOf(q.id),n=h>=0?h:8+rest.indexOf(q);for(let k=0;k<N;k++){const m=(n+k)%N,i=L[m>>4];if(!used.has(i.id+'/'+m%16)){put(q,i,m%16);break}}}return LKM_}
const lockOf=p=>lockMap().get(p.id)||null,slotOwner=(i,s)=>folk.find(q=>{const c=lockOf(q);return c&&c.i===i&&c.s===s})||null;

/* 눌러서 들여다보는 칸: 캐비닛 id/칸 → {i 캐비닛 id, s 칸, k 문이 열린 각, on} */const PEEP=new Map();

/* ── 가방과 외투 ── 원점은 쥐는 자리 */
const BAGS=['#6b5748','#454a4e','#8d7b66','#a98f76','#66736b','#c5b9a5','#59606b'],COATS=['#c4a67c','#4b5156','#454f60','#84907f','#d9cfbd','#6d5d52'];
const bagOf=p=>({k:p.sp.f?hashOf(p.id+'b')%3?'tote':'brief':hashOf(p.id+'b')%3?'brief':'tote',c:BAGS[hashOf(p.id+'bag')%BAGS.length]}),gripH=k=>k==='tote'?.46:.315;
function bagMake(o,p){const{k,c}=bagOf(p),d=mixC(c,'#2f2a26',.28),m='#c9b48a';
  if(k==='brief'){o.pad(.36,.255,.085,0,-.315,0,c,0,0,.022);o.box(.362,.014,.09,0,-.175,0,d,0,0,0);o.pad(.34,.13,.016,0,-.19,.041,mixC(c,'#ffffff',.06),0,0,.007);for(const s of[-1,1]){o.rod(s*.062,-.062,0,s*.05,-.008,0,.0075,d);o.box(.022,.03,.006,s*.1,-.2,.051,m,0,0,0)}o.rod(-.05,-.008,0,.05,-.008,0,.0085,d)}
  else{o.pad(.33,.31,.105,0,-.46,0,c,0,0,.02);o.box(.334,.016,.109,0,-.166,0,d,0,0,0);for(const z of[-.036,.036]){for(const s of[-1,1]){o.rod(s*.085,-.2,z,s*.075,-.1,z*.9,.0065,d);o.rod(s*.075,-.1,z*.9,s*.03,-.012,z*.2,.0065,d)}o.rod(-.03,-.012,z*.2,.03,-.012,z*.2,.0065,d)}o.box(.05,.034,.004,.08,-.24,.054,m,0,0,0)}}
/* 천으로 된 것: 높이마다 [높이, 두께 반, 너비 반, 주름, 앞뒤로 민 만큼, 옆으로 민 만큼] */
function cloth(R,N=30,k=5){const g=new THREE.BufferGeometry(),P=[],I=[],M=R.length;for(const[y,a,b,f=0,x0=0,z0=0]of R)for(let j=0;j<N;j++){const u=j/N*2*Math.PI,m=1+f*Math.sin(u*k+y*7);P.push(x0+a*Math.cos(u)*m,y,z0+b*Math.sin(u)*(1+(m-1)*.35))}for(let i=0;i<M-1;i++)for(let j=0;j<N;j++){const n=(j+1)%N,q=i*N;I.push(q+j,q+N+j,q+n,q+n,q+N+j,q+N+n)}for(const i of[0,M-1]){const[y,,,,x0=0,z0=0]=R[i],c=P.length/3;P.push(x0,y,z0);for(let j=0;j<N;j++){const n=(j+1)%N,q=i*N;i?I.push(c,q+n,q+j):I.push(c,q+j,q+n)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/* 깃을 걸어 둔 외투: 처진 어깨, 나란히 늘어진 소매, 아래로 갈수록 깊어지는 주름, 허리띠 */
function coatMake(o,p){const c=coatOf(p.base||p.sp,p.id).tc,d=mixC(c,'#2c2a2a',.22),l=mixC(c,'#ffffff',.07);o.rod(0,.05,0,0,-.01,0,.0035,'#a9afac');
  o.geo(cloth([[0,.016,.026],[-.03,.032,.05],[-.065,.038,.092],[-.105,.038,.13,.02],[-.17,.036,.142,.08],[-.29,.034,.134,.14],[-.43,.041,.15,.24],[-.575,.049,.166,.34]]),c);
  o.geo(cloth([[-.283,.0375,.1385,.13],[-.312,.038,.139,.14]]),d);
  for(const s of[-1,1]){o.geo(cloth([[-.085,.018,.02,0,.006,.1*s],[-.13,.031,.035,0,.012,.137*s],[-.25,.031,.036,.05,.017,.152*s],[-.4,.028,.033,.06,.022,.155*s],[-.49,.03,.036,0,.024,.156*s]],18,3),l);o.geo(cloth([[-.452,.0305,.0365,0,.0235,.1557*s],[-.466,.0308,.0368,0,.0237,.1558*s]],18,3),d)}
  o.geo(cloth([[.004,.02,.034],[-.02,.038,.062],[-.05,.044,.088],[-.066,.04,.092]],24,2),d)}
/* 서울의 달마다 보통 기온. 날씨를 아직 받지 못했을 때만 씀 */
const NORM_=[0,2,8,14,19,23,26,27,22,15,8,1],chilly=()=>SKY.temp??NORM_[kstNow().getUTCMonth()];
/* 추운 날에는 모두, 선선한 날에는 세 사람에 둘이 외투를 입음 */const coatDay=p=>{const t=chilly();return t<10||t<16&&hashOf(p.id+'coat')%3>0};
const coatC=(sp,id)=>{const n=hashOf(id+'coat'),b=new THREE.Color(/^dress/.test(sp.top)?sp.tc:sp.bc),L=COATS.map((_,k)=>COATS[(n+k)%COATS.length]);return L.find(c=>{const q=new THREE.Color(c);return Math.hypot(q.r-b.r,q.g-b.g,q.b-b.b)>.2})||L[0]};
function coatOf(sp,id){const one=/^dress/.test(sp.top);return{...sp,top:'trench',tc:coatC(sp,id),ic:one?'#f4f1ea':sp.top==='blazerN'?'#ffffff':/^(blazer|trench)/.test(sp.top)?sp.ic||'#f4f1ea':sp.tc,...(one?{bot:sp.top==='dressL'?'skirtL':'skirt',bc:sp.tc}:{}),outer:1}}
/* 먹는 중이거나 가방과 외투를 지녔거나 자리를 비운 사람은 다른 사람이 부르지 않음 */
const tied=o=>!!(o.kitted||o.dv||o.ppr||o.chg||o.food||o.hk||o.coat||o.going||o.tale||o.tome||o.cake_||o.push_||o.nite||o.mat_);
const dayKey=()=>{const d=kstNow();return d.getUTCMonth()*40+d.getUTCDate()};

/* 문을 열고, 넣거나 꺼내고, 물러나 닫음. 시각은 시작한 때부터 초: b 가방, o 입고 벗기, h 외투 걸기 */
function lockTimes(inn,bag,coat,held,kit){let t=1.35;const L={};/* p 일감을 넣음 · g 꺼냄 */if(!inn&&kit){L.p=t;t+=1.35}if(inn){if(bag){L.b=t;t+=1.55}if(coat){L.o=t;t+=2.05}if(coat||held){L.h=t;t+=1.5}}else{if(coat&&!held){L.h=t;t+=1.15}if(coat||held){L.o=t;t+=1.9}if(bag){L.b=t;t+=1.5}}if(inn&&kit){L.g=t;t+=1.4}L.z=t;L.T=t+1.65;return L}
const lockK=(q,z)=>LK.wide*(.6*smooth(.55,1.45,q)+.4*smooth(1.35,2.1,q))*(1-smooth(z+.62,z+1.3,q));
function atLocker(p,{u,i,q,w,P,G,S_,E,dt,on},inn){const L=u.L,s=u.slot,up=s<8,x=lockX(s),y=lockY(s),z=L.z,o=lockK(q,z),c=Math.cos(o),e=Math.sin(o),g=p.g,hy=y+LK.grip[up?1:0],
    at_=(l,n,y)=>P(x+.165-l*c+n*e,y,LK.z+l*e+n*c),D_=(x,z)=>V(x*Math.cos(i.a)+z*Math.sin(i.a),0,z*Math.cos(i.a)-x*Math.sin(i.a)),
    span=(a,b,f=.4)=>smooth(a,a+f,q)*(1-smooth(b-f,b,q)),B=L.b??99,O=L.o??99,H=L.h??99,gh=gripH(bagOf(p).k);
  u.door=on?o:0;u.step=9;u.most=.07;/* 열린 문에 팔꿈치가 닿지 않게 */p.tight=true;
  /* 몸: 넣을 때 다가서고, 옷을 입고 벗을 때는 물러섬 */const kv=up?.3:.8,kb=u.kb??=L.p!=null?p.duty==='off'&&homework(p)&&!!p.lock?.bag:p.kit?.in==='bag',v=Math.max(span(B-.15,B+1.35),span(H-.1,H+(inn?1.3:1.1)),kv*span((L.p??99)-.1,(L.p??99)+1.3),kv*span((L.g??99)-.1,(L.g??99)+1.35)),bk=smooth(z,z+.45,q);
  if(on&&u.in){const b=P(x-.13,0,.25+(up?.47:.5)-(up?.23:.11)*v+.1*bk),m=Math.min(1,dt*7);g.position.x+=(b.x-g.position.x)*m;g.position.z+=(b.z-g.position.z)*m}
  /* 아랫줄: 가방 바닥이 닿을 때까지 무릎을 굽힘 */const dn=up?0:Math.max(span(B,B+1.3,.5),.42*span(H-.1,H+1.25,.45),.../* 일감: 벽 꽂이면 조금, 가방이면 깊이 */[kb?.8*span((L.p??99)+.3,(L.p??99)+1.5,.45):.2*span((L.p??99)-.1,(L.p??99)+1.3,.45),(kb?.8:.2)*span((L.g??99)-.1,(L.g??99)+(kb?1.05:1.3),.45)],.12*span(.1,1.7),.1*span(z+.2,z+1.6));p.low=.95*dn*w;p.chest.rotation.x+=(up?.05*v:0)*w;
  /* 왼손으로 열고, 왼팔에 일감을 안았으면 오른손으로 */{const n=(u.oh??=p.kitted?0:1);G(n,at_(.288,.045,hy),E(.12,1.5,.32),'grip','can',D_(-e,-c),n?D_(c,-e):D_(-c,e))}
  p.racks(q,{L,P,D_,x,y,r:rackY(s),on,w});
  /* 가방 */if(q>B-.05){const n=inn?0:1,r=n?-1:1,t=q-B,F=p.dir(.3,-.25*r,-.92),Q=p.dir(.12,-r,.05),D=P(x+LK.bag,y+gh+.012,.045),A=S_(.34,.12*r,up?1.16:.8);
      if(inn){if(t<1.05)G(n,A.lerp(D,smooth(.4,.98,t)),smooth(0,.45,t),'grip','can',F,Q);else G(n,D.clone().add(V(0,.06,0)).lerp(A,smooth(1.2,1.6,t)),1-smooth(1.25,1.65,t),'grip','can',F,Q);if(on&&t>1.05&&p.hk==='bag'){p.hk=null;p.lock.bag=true}}
      else{const f=smooth(.92,1.4,t);G(n,D.lerp(A,f),smooth(0,.6,t)*(1-smooth(1.15,1.6,t)),'grip','can',F,Q);if(on&&t>.85&&p.lock.bag){p.lock.bag=false;p.hk='bag';p.hi_=1}}}
  /* 외투: 깃을 잡고 어깨에서 벗거나 걸침. 옷은 dayRun 이 몸 짓는 일이 끝난 뒤에 바꿈 */
  if(q>O-.05&&q<O+2.1){const t=q-O;for(const n of[0,1]){const r=n?-1:1,K=(inn?COAT_.off:COAT_.on)[n],[f,d,h]=keyed(K,t),k=smooth(0,.3,t)*(inn&&!n?1-smooth(1.95,2.1,t):1-smooth(K[K.length-1][0]-.1,K[K.length-1][0]+.3,t)),bh=smooth(.06,-.06,f);p.hold2(n,S_(f,r*d,h),k*w,V(p.arm[n][2]*(.35+.7*bh),-1+.5*bh,-.25-.7*bh),'grip');p.aim(n,p.dir(.35-.75*bh,-r*.55*(1-bh),.55-1.3*bh),p.dir(-.9+.9*bh,-r*bh,-.1),k*w)}p.chest.rotation.x-=.05*smooth(.4,1,t)*(1-smooth(1.3,1.8,t))*w;if(on&&t>(inn?1.12:.82)&&!u.sw){u.sw=1;p.redo=!inn;p.hk=inn?'coat':p.hk==='coat'?null:p.hk;if(inn)p.hi_=0}}
  if(q>H-.1){const t=q-H,D=P(x+.05,y+LK.hook,.06),A=S_(.32,.13,up?1.28:1);
      if(inn){const r=smooth(.05,.7,t);if(t<.86)G(0,A.lerp(D,r),smooth(-.1,.25,t),'grip','can');else G(0,D.clone().lerp(A,smooth(1.02,1.4,t)),1-smooth(1.02,1.42,t),'grip','can');if(on&&t>.86&&p.hk==='coat'){p.hk=null;p.lock.coat=true}}
      else{G(0,D.lerp(A,smooth(.72,1.15,t)),smooth(0,.5,t)*(q>O+.1?1-smooth(O+.1,O+.4,q):1),'grip','can');if(on&&t>.66&&p.lock.coat){p.lock.coat=false;p.hk='coat';p.hi_=0}}}
  /* 물러나 문 바깥쪽을 손바닥으로 밀어 닫음 */if(q>z){const t=q-z,m=1-smooth(.34,.6,t),f=smooth(1.24,1.5,t);G(0,at_(.24+.05*m,.025+.044*p.hn*p.k+.13*m+.12*f,up?hy:hy+.05),smooth(.16,.55,t)*(1-smooth(1.26,1.62,t)),'desk',undefined,V(0,1,0).addScaledVector(D_(c,-e),.22).normalize(),D_(-e,-c))}
  p.head.rotation.x+=(up?.06:.16*dn+.1)*w}
/* ── 캐비닛 차례 ── 가까이 온 사람부터. 옆 칸 사람과 .75 m 넘게 떨어질 때만 다가가고, 그동안은 한 걸음 뒤 빈 곳에서 기다림. 앉아 있던 사람은 제 차례가 될 때까지 일어나지 않음.
   lk 쓰고 있거나 바로 앞까지 온 칸 · nr_ 멀리서 걸어오는 칸(자리를 맡지는 않음) · lkG 그때의 갈 곳 · LINE_ 캐비닛마다 [{p 사람, x 제 칸, t 마지막으로 물은 때, g 기다릴 곳으로 가는 길}] */
const LINE_=new Map(),lineAt=i=>{let L=LINE_.get(i.id);if(!L)LINE_.set(i.id,L=[]);for(let n=L.length;n--;){const e=L[n],p=e.p;if(p.away||p.lk||p.bar===i.id||!folk.includes(p)||NOW-e.t>9&&!(p.path&&p.goal_===e.g))L.splice(n,1)}return L},
  atLock=(i,p)=>folk.filter(o=>o!==p&&o.lk?.i===i),nextTo=(x,c)=>Math.abs(x-c.x)<.75,/* 제 칸 앞까지 몇 걸음 안 남음 */closeTo=(p,c)=>{const f=spin({x:c.x,z:.7},c.i.x,c.i.z,c.i.a);return p.lvNow()===c.i.lv&&gap_(p.where(),[f.x,f.z])<4.4},
  signUp=(p,c)=>{const L=lineAt(c.i);let e=L.find(e=>e.p===p);if(!e)L.push(e={p,x:c.x});e.x=c.x;e.t=NOW;return e},
  /* 나보다 먼저 쓸 사람들이 설 자리 */foots=(i,p)=>{const L=lineAt(i),n=L.findIndex(e=>e.p===p),X=(n<0?L:L.slice(0,n)).map(e=>e.x);for(const o of folk){const k=o!==p&&!o.away&&(o.lk||o.nr_);if(k?.i===i)X.push(k.x)}return X.map(x=>{const f=spin({x:x-.13,z:.7},i.x,i.z,i.a);return[f.x,f.z]})},
  /* 줄에 없이 그 앞에 서 있는 사람에게는 비켜 달라고 함 */shoo=(p,c)=>{const f=spin({x:c.x-.13,z:.7},c.i.x,c.i.z,c.i.a),F=[f.x,f.z],L=lineAt(c.i);for(const o of folk)if(o!==p&&!o.away&&!o.path&&o.lvNow()===c.i.lv&&gap_(o.where(),F)<1&&['idle','phone','stretch','read'].includes(o.mode)&&!L.some(e=>e.p===o)&&!o.tale&&!o.tk&&!o.pal&&!o.guest&&!o.todo?.length)o.budge(p,F,c.i.lv)},
  /* 앞사람이 돌아서 나올 때까지 그 자리에 들어서지 않음 */myTurn=(p,c)=>{const e=signUp(p,c),L=lineAt(c.i),U=atLock(c.i,p),f=spin({x:c.x-.13,z:.7},c.i.x,c.i.z,c.i.a);return U.length<4&&!U.some(o=>nextTo(o.lk.x,c))&&![...PEEP.values()].some(q=>q.i===c.i.id&&q.k>.03&&nextTo(lockX(q.s),c))&&!L.slice(0,L.indexOf(e)).some(o=>nextTo(o.x,c))&&!folk.some(o=>o!==p&&!o.away&&!o.hid&&o.lvNow()===c.i.lv&&gap_(o.where(),[f.x,f.z])<1)},
  lockBusy=p=>{const c=lockOf(p);if(!c)return false;const L=lineAt(c.i).filter(e=>e.p!==p).map(e=>e.x),U=folk.filter(o=>o!==p&&(o.lk||o.nr_)?.i===c.i).map(o=>(o.lk||o.nr_).x);return U.length+L.length>3||U.concat(L).some(x=>nextTo(x,c))};
/* 커피 기계를 누가 쓰고 있거나 먼저 기다리는 사람이 있음 */
const barBusy=(i,me)=>{const L=lineAt(i),n=L.findIndex(e=>e.p===me);return folk.some(o=>o!==me&&o.bar===i.id&&(o.mode==='use'||o.path)&&o.duty!=='meet'&&o.duty!=='off')||(n<0?L.length:n)>0};
/* 열어 둔 문짝도 팔이 비켜 갈 물건 */
const NONE_=[];NONE_.lo=[9,9,9];NONE_.hi=[-9,-9,-9];
function lockBox(p){const c=p.lk;if(!c)return[];const i=c.i,l=LK.leaf/2,h=LK.h/2,o={k:0,c:[-l,h,0],U:[1,0,0,0,1,0,0,0,1],h:[l,h,.012],lo:[-2*l,0,-.012],hi:[0,2*h,.012],pl:2},B=[o],at=()=>spin({x:c.x+.165,z:LK.z},i.x,i.z,i.a);B.lo=o.lo;B.hi=o.hi;return[{i:0,y:floorY(i.lv)+lockY(c.s),get B(){const u=p.u;return u?.L&&u.i===i&&u.t>1.55&&u.t<u.L.z?B:NONE_},w:{get x(){return at().x},get z(){return at().z},get a(){return i.a+(p.u?.door||0)}}}]}
/* 외투를 벗고 걸치는 두 손 [때, 앞으로, 바깥으로, 높이]: 깃을 잡아 어깨 뒤로 넘기고, 뒤에서 빼 오른손에 모아 듦 */
const COAT_={off:[[[0,.2,.09,1.2],[.4,.17,.08,1.27],[.8,.06,.25,1.33],[1.15,-.13,.31,1.08],[1.5,-.02,.35,1.06],[2,.32,.13,1.28]],[[0,.2,.09,1.2],[.4,.17,.08,1.27],[.8,.06,.25,1.33],[1.15,-.13,.31,1.08],[1.45,-.08,.29,.95]]],on:[[[0,.32,.13,1.28],[.45,.02,.36,1.16],[.85,-.13,.3,1.16],[1.2,.1,.3,1.06],[1.55,.19,.07,1.2]],[[0,.12,.26,1],[.45,-.08,.3,1.02],[.85,-.13,.3,1.16],[1.2,.1,.3,1.06],[1.55,.19,.07,1.2]]]};
function keyed(K,t){let a=K[0];for(const b of K){if(t<b[0]){const u=smooth(a[0],b[0],t);return[1,2,3].map(j=>a[j]+(b[j]-a[j])*u)}a=b}return a.slice(1)}
Object.assign(EXTRA,{stow(q){atLocker(this,q,true)},gear(q){atLocker(this,q,false)},kitin(q){atLocker(this,q,false)},kitout(q){atLocker(this,q,true)}});

Object.assign(Person.prototype,{
  /* 외투를 입히거나 벗김. 몸을 새로 짓는 일이라 tick 밖에서만 부름 */
  outer(on){const k=folk.indexOf(this),sp=people[k]||this.base||this.sp;if(on)this.base=sp;this.pm=this.pm0=this.hb_=null;this.pk=undefined;this.coat=on;this.dress(on?coatOf(sp,this.id):sp)},
  /* 캐비닛에 넣기(true) · 꺼내기(false). only: 외투만 */
  do_lock(inn,only){const c=lockOf(this),w=this.coat;this.lock??={bag:true,coat:coatDay(this)};if(!inn&&!w&&this.hk!=='coat')this.lock.coat=coatDay(this);const held=this.hk==='coat',bag=inn?this.hk==='bag':this.lock.bag&&!only&&!this.hk,coat=inn?!!w:!w&&(held||this.lock.coat),K=this.kit,kit=!only&&!!K&&(inn?!!K.in&&!this.kitDue():this.kitted);if(!bag&&!coat&&!held&&!(kit&&!inn))return false;
    if(!c||(this.lt=(this.lt||0)+1)>5){/* 캐비닛이 없거나 닿지 못하면 조용히 챙김 */this.lt=0;this.hk=inn?null:bag?'bag':null;this.hi_=0;this.lock={bag:inn,coat:inn&&(coat||held)};if(kit){K.at=null;K.in=inn?null:homework(this)?'bag':'lock'}if(coat!==!!w||inn&&w)this.redo=!inn;return false}
    /* 나가려는 사람은 붐비면 있던 데서 조금 더 있고, 들어온 사람은 뒤에서 기다림 */if(!inn&&!lineAt(c.i).some(e=>e.p===this)&&lockBusy(this)){this.lt--;this.stay('idle',null,2+rnd()*2);return true}
    const by=closeTo(this,c);if(by&&!myTurn(this,c)){this.lt--;shoo(this,c);return this.linger(c)}
    return this.atDoor(inn?'stow':'gear',lockTimes(inn,bag,coat,held,kit),c,by)},
  atDoor(k,L,c,by){if(!this.useAt(c.i,k,c.x-.13,L.T,()=>{this.lk=null;this.lt=0},.46))return false;const go=this.then;this.then=()=>{go();if(this.u&&/stow|gear|kit/.test(this.u.k)){this.u.L=L;this.u.slot=c.s;this.lk=c;this.nr_=null}};this[by?'lk':'nr_']=c;this.lkG=this.goal_;return true},
  /* 걸어오다 가까워지면 그때 차례를 봄: 비었으면 그대로 다가가고, 아니면 뒤에서 기다림 */
  nearing(){const c=this.nr_;if(!closeTo(this,c))return;this.nr_=null;if(myTurn(this,c))this.lk=c;else{this.lt=Math.max(0,this.lt-1);this.linger(c)}},
  /* 차례를 기다릴 곳: 제 칸에서 한 걸음 반 뒤, 둘레가 비고 다른 사람과 떨어진 자리. 서 있던 데가 그런 곳이면 그대로 */
  linger(c){const i=c.i,lv=i.lv,l=this.lvNow(),w=this.where(),e=signUp(this,c),face=()=>{const q=spin({x:c.x,z:.25},i.x,i.z,i.a),w=this.where();return Math.atan2(q.x-w[0],q.z-w[1])},/* 기다릴 곳까지 걸어오는 동안에도 줄에서 빠지지 않음 */rest=()=>{signUp(this,c);this.stay('idle',face(),.4+rnd()*.5)},S=[],F=spin({x:c.x,z:.8},i.x,i.z,i.a),
      full=q=>folk.some(o=>{if(o===this||o.away||o.hid||o.lvNow()!==lv)return false;const g=o.path?o.goal_?.[0]===lv&&o.goal_[1]:o.where();return g&&gap_(g,q)<.85}),
      /* 먼저 쓸 사람이 설 자리 앞은 비워 둠 */A=foots(i,this),inWay=q=>A.some(f=>gap_(f,q)<1.08);
    if(l===lv&&!this.path&&e.at&&gap_(w,e.at)<.4&&!full(w)&&!inWay(w)){rest();return true}
    for(let z=1.5;z<3.7;z+=.35)for(let x=-2.8;x<2.9;x+=.4){const s=spin({x,z},i.x,i.z,i.a),q=[s.x,s.z],r=room(lv,...q);if(r<.5||full(q)||!sees(lv,q,[F.x,F.z]))continue;S.push([Math.hypot(x-c.x,z-1.6)+(inWay(q)?9:0)+Math.max(0,.9-r)*3+(l===lv?gap_(w,q)*.25:0),q])}
    S.sort((a,b)=>a[0]-b[0]);for(const[,q]of S.slice(0,4)){const n=near(lv,...q,.3,.4);if(n&&this.goTo(lv,n,rest)){e.at=n;e.g=this.goal_;return true}}this.stay('idle',null,1.5+rnd());return true},
  /* 추운 날 밖에 나갈 때는 누구나 외투부터 꺼내 입음. 차례가 너무 늦으면 나가기를 그만둠 */
  coatThen(why,go){this.going=why;const t0=NOW,get=()=>{if(this.coat)return false;if(NOW-t0>75){this.todo=this.going=null;return false}const r=this.do_lock(false,true);if(r&&!this.lk)this.todo.unshift(get);return r};this.todo=[get,go];if(this.next())return true;this.going=null;return false},
  coatFirst(go=()=>this.do_stroll()){return!(this.lvNow()===4||this.coat||this.going||this.box||this.pack||!coatDay(this)||lockBusy(this))&&this.coatThen('stroll',go)},
  /* 이제 나갈 사람인데 캐비닛이 붐비면 앉은 채로 기다림 */
  holds(D){return this.mode==='sit'&&this.lvNow()!==4&&!this.hk&&!this.coat&&(D==='off'||!D&&!this.need&&hungry(this)&&mealOf(this).out&&coatDay(this))&&lockBusy(this)},
  /* 들어와 있는데 가방이나 외투를 아직 지녔으면 그것부터 */
  stows(){if(this.going){if(this.todo)return false;this.going=null}if(this.duty==='off'||!this.hk&&!this.coat)return false;return this.do_lock(true)},
  /* 손에 매달려 늘 아래로 늘어지는 가방과 외투 */
  hang_(dt){const k=this.hk,n=this.hi_||0;if(this.hb_&&(this.hb_.k!==k||this.hb_.parent!==this.g)){if(this.hb_.parent)this.hb_.parent.remove(this.hb_);drop(this.hb_);this.hb_=null}if(!k)return;
    if(!this.hb_){const b=new Batch();(k==='bag'?bagMake:coatMake)(at(b,0,0,0,k==='bag'?Math.PI/2:0),this);this.hb_=b.build();this.hb_.traverse(m=>m.castShadow=false);this.hb_.k=k;this.g.add(this.hb_)}
    const ha=this.arm[n][3];ha.updateWorldMatrix(true,false);this.hb_.position.copy(this.g.worldToLocal(ha.localToWorld(V(0,-.066*this.hn,-.028))));this.shape(n,'grip');const h=this.hs_??=[0,0],d=Math.min(dt,.04);h[1]+=((-this.ax*.05+Math.sin(this.ph*Math.PI*2)*.05*Math.min(1,this.v)-h[0])*60-h[1]*8)*d;h[0]+=h[1]*d;this.hb_.rotation.set(h[0],0,0);this.hb_.visible=this.sitK<.05}
});

/* ── 드나들기 ── 정문 앞 길에서 나타남. 점심을 먹고 온 사람은 가방이 없음 */
function enter(p){const q=near(4,11+(rnd()-.5)*2,40.5)||[11,40],back=p.trip;p.trip=p.going=p.due=null;p.came=NOW;if(back)mealOf(p).was='out';p.away=false;p.path=null;p.seat=null;p.sitK=0;p.g.visible=true;p.g.position.set(X(q[0]),elev(...q,-3,1)||0,Z(q[1]));p.g.rotation.y=Math.PI;p.mode='idle';p.out='x';p.left=.2+rnd()*2;p.lk=null;p.lt=0;
  if(!back){p.lock={bag:false,coat:false};p.hk='bag';p.hi_=0;const c=coatDay(p);if(c!==!!p.coat)p.outer(c)}}
/* 여럿이 한꺼번에 나오는 아침에는 몇 초씩 사이를 둠 */
function comes(p,now){p.due=NOW+(now?0:folk.filter(q=>q!==p&&q.away&&q.due>NOW-.1).length*(3+rnd()*5))}
/* 때가 된 사람을 한 명씩 들임: 앞사람과 네 걸음 넘게 떨어져서, 캐비닛까지 걸어오는 동안 옆 칸 사람이 볼일을 마칠 것 같을 때 */
let cameAt=-9;function arrivals(m){if(NOW-cameAt<4.4&&NOW>cameAt)return;const W=folk.filter(p=>p.away&&p.duty!=='off'&&(p.due!=null&&NOW>=p.due||p.due==null&&p.trip&&(m>=p.trip.back||m<700||p.duty==='meet'||p.sum)));if(!W.length)return;
  const on=p=>NOW+33/p.tr.pace+2,B=folk.filter(o=>!o.away&&(o.lk||o.duty!=='off'&&(o.hk||o.coat)&&!o.going)).map(o=>{const c=lockOf(o),w=o.where(),u=o.u?.L;return c&&{c,u,t:u?NOW+Math.max(0,u.T-o.u.t):NOW+(Math.abs(w[1]-c.i.z)+Math.abs(w[0]-c.i.x)*.4)/(1.16*o.tr.pace)+2.5}}).filter(Boolean).sort((a,b)=>a.t-b.t);
  /* 앞사람들이 차례로 쓰고 물러나는 때 */B.forEach((b,n)=>{if(!b.u)b.t=Math.max(b.t,...B.slice(0,n).filter(a=>a.c.i===b.c.i&&nextTo(a.c.x,b.c)).map(a=>a.t))+11.5});
  const ok=p=>{const c=lockOf(p);return!c||B.length<6&&B.every(b=>b.c.i!==c.i||!nextTo(b.c.x,c)||on(p)>b.t+3)},p=W.filter(ok).sort((a,b)=>!!(b.sum||b.duty==='meet')-!!(a.sum||a.duty==='meet')||(a.due||0)-(b.due||0))[0];if(p){enter(p);cameAt=NOW}}

/* ── 점심 ── 열두 시부터 열두 시 사십 분까지. 나갈지 안에서 먹을지는 사람과 날마다 다름 */
function mealOf(p){const d=dayKey();if(p.meal?.d===d)return p.meal;const m=minuteNow(),t=chilly();return p.meal={d,out:hashOf(p.id+d+'m')%100<(!dry()?16:t<0?34:t>31?38:55),at:720+hashOf(d+p.id)%11,back:752+hashOf(p.id+'b'+d)%8,done:m>=750}}
const hungry=p=>{const M=mealOf(p),m=minuteNow();return!M.done&&m>=M.at&&m<750};
/* ── 화장실 ── 하루 네 번에서 일곱 번. 밤에 일하는 사람은 밤에도 */
const NIGHTLY=['scout','trend'];
function wcDay(p){const d=dayKey();if(p.wcs?.d===d)return p.wcs;const n=4+hashOf(p.id+'wc')%4,late=NIGHTLY.includes(p.id),A=late?510:435,B=late?1435:1375,L=[],m=minuteNow();for(let k=0;k<n;k++)L.push(A+(k+.12+(hashOf(p.id+d+'w'+k)%76)/100)*(B-A)/n);if(late)L.unshift(35+hashOf(d+p.id)%60,190+hashOf(p.id+d)%50);return p.wcs={d,L,n:L.filter(t=>t<m).length}}
/* 칸: [층, 여자 칸인가, 문 왼쪽 끝, 문 자리, 문이 열리는 쪽] */
const STALLS=[0,1,2,3].map(i=>[1,1,17.05+i*1.15,1.95,1]).concat([0,1].map(i=>[1,0,17.08+i*1.15,8.4,-1]),[[2,1,17.05,1.95,1],[2,1,18.2,1.95,1],[2,0,19.42,1.95,1]]).map(([lv,f,x,z,s],n)=>({lv,f,x,z,s,id:'stall'+n,k:0,full:0}));
Object.assign(Person.prototype,{
  /* 몸이 먼저인 일: 화장실, 점심 */
  needs(){if(this.duty==='meet'||this.duty==='off'||this.sum)return false;return!!this.need&&this.do_wc()||hungry(this)&&this.do_lunch()},
  do_wc(){const l=this.lvNow(),L=STALLS.filter(s=>!!s.f===!!this.sp.f&&!folk.some(o=>o!==this&&o.spot===s.id)&&items.some(i=>i.t==='wc'&&i.lv===s.lv&&Math.abs(i.x-s.x-.58)<.5&&Math.abs(i.z-s.z+s.s*1.15)<.8)).sort((a,b)=>Math.abs(a.lv-l)-Math.abs(b.lv-l)||rnd()-.5);
    for(const s of L){const p=near(s.lv,s.x+1.02,s.z+s.s*.72,.6);if(p&&this.goTo(s.lv,p,()=>{this.need=0;this.mode='wc';this.left=99;if(this.cupped)this.vs=null;this.bt=null;this.chg={wc:s,i:{id:s.id},n:0,u:0,v:0,w0:0,T:75+rnd()*105,then:()=>{if(!this.do_wash(s.lv))this.stay('idle',null,.5)}}})){this.spot=s.id;return true}}
    if((this.nt=(this.nt||0)+1)>6){this.nt=0;this.need=0}return false},
  /* 점심: 외투를 챙겨 나가거나, 냉장고에서 꺼내 앉아서 먹음 */
  do_lunch(){const M=mealOf(this);if(M.out&&this.duty!=='work'&&!this.box&&!this.pack){if(!this.coat&&coatDay(this)&&lockBusy(this))return false;this.going='lunch';const out=()=>{const q=near(4,11+(rnd()-.5)*2,41);return!!q&&this.goTo(4,q,()=>{this.trip={back:M.back};this.away=true;this.g.visible=false})&&(M.done=true)};if(!this.coat&&coatDay(this)?this.coatThen('lunch',out):out())return true;this.going=null;return false}
    if(this.cupped)return false;return this.do_meal()},
  do_meal(){const i=this.pick(i=>i.t==='fridge'&&!folk.some(o=>o!==this&&o.spot===i.id)),M=mealOf(this),bar=()=>{const S=[];for(const s of items)if(s.t==='stool'&&items.some(o=>/^(island|saloon)$/.test(o.t)&&o.lv===s.lv&&s.lv===1&&Math.hypot(o.x-s.x,o.z-s.z)<1.9)&&!taken({id:s.id,n:0},this))S.push({id:s.id,n:0});return S[rnd()*S.length|0]};if(!i)return false;
    const box=this.duty!=='work'&&!!bar(),seat=()=>{const b=box&&bar(),ok=b?this.toSeat(b):byId(this.home)&&!taken({id:this.home,n:0},this)&&this.toSeat({id:this.home,n:0});if(!ok){this.food=null;return false}this.food.k=b?'lunch':'bread';return true};
    this.todo=[seat,()=>this.food&&this.do_toss()];if(!this.useAt(i,'fridge',-.64,5.7)){this.todo=null;return false}M.done=true;M.was='in';this.food={k:box?'lunch':'bread',t:0,T:box?330+rnd()*210:170+rnd()*120};return true},
  /* 다 먹은 것을 분리수거함에 */
  do_toss(){const i=this.pick(i=>i.t==='bins'&&!folk.some(o=>o!==this&&o.spot===i.id));if(this.food?.k!=='lunch'||!i||!this.useAt(i,'toss',.18,2.7)){this.food=null;return false}return true}
});
/* 칸에 드나들기: 문을 당겨 열고(0) 들어가(1) 돌아서서 닫으면 가림막이 올라오고(2) 안에 있다가(3) 가림막이 내려가면 문을 밀고(4) 나옴(5). 안은 그리지 않음 */
function toileting(p,dt){const c=p.chg,s=c.wc,g=p.g.position,wx=x=>X(s.x+x),wz=z=>Z(s.z+s.s*z),out=s.s>0?0:Math.PI,k=(a,b)=>smooth(a,b,c.u),next=()=>{c.n++;c.u=c.v=0;c.w0=0};c.u+=dt;p.left=99;s.by=p;
  const go=(x,z)=>{const ex=wx(x)-g.x,ez=wz(z)-g.z,d=Math.hypot(ex,ez);if(d<.025||c.u>7)return true;if(d>.12||p.face0==null)p.face0=Math.atan2(ex,ez);const off=Math.abs(turn_(p.face0-p.g.rotation.y));c.v+=K_((off>.8?0:Math.min(.8,.12+d*2.2)*Math.cos(off))-c.v,-3*dt,1.6*dt);const m=Math.min(d,c.v*dt)/d;g.x+=ex*m;g.z+=ez*m;p.v=Math.max(p.v,c.v);return false},turned=()=>{if(Math.abs(turn_(p.face0-p.g.rotation.y))>.4&&c.u<3)c.w0=c.u;return c.u-c.w0};
  c.h=0;const stay=p.duty==='meet'||p.duty==='off'||p.sum?12:c.T;
  if(c.n===0){p.face0=out+Math.PI;const t=turned();s.k=1.7*smooth(.45,1.35,t);c.h=smooth(.05,.4,t)*(1-smooth(.8,1.1,t));if(t>1.4)next()}
  else if(c.n===1){if(go(...(c.in?[.6,-.42]:[.66,.34])))c.in?next():(c.in=1,c.u=0)}
  else if(c.n===2){p.face0=out;const t=turned();s.k=1.7*(1-smooth(.1,1,t));c.h=smooth(.35,.7,t)*(1-smooth(1,1.25,t));s.a=smooth(.8,1.3,t);s.l=smooth(1.25,1.55,t);if(t>1.6){p.hid=true;p.g.visible=false;next()}}
  else if(c.n===3){s.b=k(0,.5)*(1-smooth(stay-.5,stay,c.u));if(c.u>stay)next()}
  else if(c.n===4){p.hid=false;p.face0=out;s.b=0;s.l=1-k(0,.3);s.a=1-k(.25,.75);s.k=1.7*k(.95,1.6);c.h=k(.65,.95)*(1-k(1.25,1.5));if(c.u>1.55)next()}
  else if(c.n===5){if(go(...(c.o?[.98,.76]:[.64,.3])))c.o?next():(c.o=1,c.u=0)}
  else{p.chg=null;p.spot=null;p.mode='idle';p.left=0;p.nt=0;c.then()}}
Object.assign(Person.prototype,{
  /* 칸 문의 손잡이를 잡고 당기거나 밂 */
  latch(){const c=this.chg,s=c?.wc;if(!s||!(c.h>.01))return;const q=s.k,inn=c.n>=2?-1:1,n=(s.s>0)===(inn>0)?1:0,nx=-Math.sin(q)*inn,nz=s.s*Math.cos(q)*inn,F=V(-nx,0,-nz),W=V(X(s.x+.25+.585*Math.cos(q)+nx*.05),floorY(s.lv)+1.03,Z(s.z+s.s*.585*Math.sin(q)+nz*.05));this.hold2(n,W.addScaledVector(F,-.09*this.hn),c.h,V(this.arm[n][2]*.4,-1,-.35),'grip');this.aim(n,F,this.dir(0,n?1:-1,0),c.h)}
});
/* 칸 문과 가림막. 벽과 함께 낮아지도록 벽 묶음에 달아 둠 */
function stalls(dt){if(!house)return;for(const s of STALLS){const root=s.lv===2?house.w2:house.walls,f=s.lv===2?house.fade2:null;
    if(s.m?.parent!==root){const b=new Batch(),o=at(b,0,0,0);o.box(.655,1.85,.028,.3375,.1,0,'#e9e3d6');for(const e of[-1,1])o.rod(.585,.98,e*.03,.585,1.06,e*.03,.009,'#a9afac');s.m=b.build(f);const d=s.dot=new THREE.Mesh(new THREE.BoxGeometry(.034,.014,.006),new THREE.MeshBasicMaterial({color:'#8fb39a'}));d.position.set(.5,1.02,s.s*.017);s.m.add(d);s.m.position.set(X(s.x+.25),0,Z(s.z));root.add(s.m)}
    if(s.by?.chg?.wc!==s){s.by=null;s.k=Math.max(0,s.k-dt*1.6);s.a=Math.max(0,(s.a||0)-dt*2);s.l=Math.max(0,(s.l||0)-dt*4);s.b=0}
    s.m.rotation.y=-s.s*s.k;s.dot.material.color.set(s.by&&s.k<.05?'#d9806c':'#8fb39a');
    if(s.a>.01){if(s.c?.parent!==root){const mk=F_=>{const b=new Batch();F_(at(b,0,0,0));return b.build(f)},C='#eceeec';s.c=new THREE.Group();s.c.add(mk(o=>{for(const e of[-1,1]){o.box(.02,1,1.6,e*.52,0,0,C);o.box(1.06,1,.02,0,0,e*.8,C)}}),mk(o=>o.box(1.06,.03,1.62,0,0,.81,C)));s.c.position.set(X(s.x+.575),0,Z(s.z-s.s*.83));s.c.children[1].position.z=-.81;root.add(s.c)}
      const h=root.scale.y||1,H=Math.max(2.02,2.06/h),y=s.a*(H+(2.02-H)*(s.b||0));s.c.visible=true;s.c.children[0].scale.y=y;s.c.children[1].visible=s.l>.01;s.c.children[1].position.y=y;s.c.children[1].scale.set(1,1/h,Math.max(.01,s.l))}else if(s.c)s.c.visible=false}}

/* ── 앉아서 먹기 ── 도시락은 탁자에 놓고 젓가락으로, 빵은 왼손에 들고 */
Object.assign(HELD,{lunch:{y:[0,0,1],z:[1,0,0],o:[0,.098,.03],how:'open'},sticks:{y:[0,1,0],z:[0,0,1],o:[.012,.125,.02],how:'pinch'}});
Object.assign(MADE,{lunch(b){const o=at(b,0,0,0);o.pad(.19,.05,.13,0,-.025,0,'#e9dfc9',0,0,.014);o.box(.194,.006,.134,0,.009,0,'#c6a377',0,0,0)},
  sticks(b){for(const s of[-1,1])b.add(new THREE.CylinderGeometry(.0024,.0036,.2,6),new THREE.Matrix4().makeRotationZ(s*.03).setPosition(s*.004,.045,0),'#a78358',0)}});
function trayMake(){const b=new Batch(),o=at(b,0,0,0);o.pad(.19,.04,.13,0,0,0,'#e9dfc9',0,0,.014);o.box(.172,.004,.112,0,.0385,0,'#f7f3e8',0,0,0);o.pad(.085,.014,.1,-.04,.037,0,'#fdfcf8',0,0,.007);for(const[x,z,c]of[[.03,-.03,'#d99a6c'],[.065,-.03,'#8fae7c'],[.03,.022,'#e6c46a'],[.065,.022,'#c9705c']])o.pad(.03,.014,.04,x,.037,z,c,0,0,.007);o.pad(.19,.012,.13,.03,0,-.155,'#c6a377',0,0,.006);return b.build()}
Object.assign(Person.prototype,{
  eats(dt,t){this.latch();const f=this.food;if(!f){if(this.fm)this.bus();return}if(this.duty==='meet'||this.duty==='off'||this.sum){this.food=null;return}
    if(this.sitK<1||this.path){if(f.t>0&&f.k==='lunch'&&this.sitK<1){this.bus();this.lunch_()}else if(this.mode!=='use'&&f.k&&!f.t&&this.sitK<.6)f.k==='lunch'?this.lunch_():this.bun_();return}
    /* 탁자 쪽으로 돌아앉은 뒤부터 */if(f.k==='lunch'){const g=this.g.position,o=items.filter(o=>/^(island|saloon)$/.test(o.t)).sort((a,b)=>Math.hypot(a.x-g.x-11,a.z-g.z-13)-Math.hypot(b.x-g.x-11,b.z-g.z-13))[0];if(o){const l=spin({x:g.x+11-o.x,z:g.z+13-o.z},0,0,-o.a),d=T[o.t],e=spin({x:l.x-K_(l.x,-d.w/2,d.w/2),z:l.z-K_(l.z,-d.d/2,d.d/2)},0,0,o.a),a=Math.atan2(-e.x,-e.z);if(Math.abs(turn_(a-this.g.rotation.y))>.3){this.left=Math.max(this.left,3);this.bus();this.lunch_();return}}}
    f.t+=dt;if(f.t>f.T){if(!f.end){f.end=1;this.left=Math.min(this.left,.4)}if(f.k==='bread')this.food=null;return}this.left=Math.max(this.left,1.5);this.idea=null;
    const a=this.g.rotation.y,g=this.g.position,q=(f.t*.62+this.seed)%4.4,k=smooth(0,.8,f.t),Y=this.lvNow(),talk=this.tk&&this.word;
    if(f.k==='lunch'){const y=floorY(Y)+.96,C=V(g.x+Math.sin(a)*.47,y,g.z+Math.cos(a)*.47);if(!this.fm){this.fm=trayMake();scene.add(this.fm)}this.fm.position.copy(C);this.fm.rotation.y=a+Math.PI;this.fm.visible=this.g.visible;
      const r=talk?0:smooth(.9,1.7,q)*(1-smooth(2.5,3.2,q)),d=V(C.x,y+.075+.03*Math.abs(Math.sin(q*3))*(1-r),C.z).add(this.dir(.0,.03-.05*Math.sin(f.t*.4),0)),M=this.mouthAt(V(-.012,-.008,.008)).add(this.dir(.045,.05,-.035));
      this.stick_=true;this.grab(0,'sticks',d.addScaledVector(this.dir(-.05,.05,.05),1).lerp(M,r),this.dir(.55-.35*r,-.55+.1*r,-.62+.72*r),this.dir(.1-.6*r,-.35,-.9+.55*r),k);this.hold(1,V(C.x,y+.06,C.z).add(this.dir(-.1,-.19,0)),k*.95,.9,'desk');this.chest.rotation.x+=.1*k;this.head.rotation.x+=(.3*(1-r)+.05)*k}
    else{const r=talk?0:smooth(.6,1.4,q)*(1-smooth(2,2.8,q));this.bun_(r,k,1-.62*f.t/f.T)}
    /* 씹는 동안 */if(q>2.6&&q<4.3&&!talk)this.head.rotation.x+=Math.sin(f.t*9)*.012*k},
  bus(){if(this.fm){scene.remove(this.fm);drop(this.fm);this.fm=null}},
  lunch_(){const n=this.path||this.mode==='up'||this.mode==='sit'||this.mode==='walk'||this.mode==='idle'?1:0;if(!n)return;this.grab(1,'lunch',this.facing().add(V(0,-.06,0)),this.dir(.5,.72,.05),V(0,1,0),.95,'open');this.prop('lunch')},
  bun_(r=0,k=.9,s=1){this.prop('bread');this.grab(1,'bread',this.facing().add(this.dir(0,-.06,-.02)).lerp(this.mouthAt(V(0,-.008,.008)),r),this.dir(.55-.45*r,.62,.35+.25*r),this.dir(-.25-.5*r,.3,.85-.4*r),k);if(this.pm&&this.pk==='bread')this.pm.scale.setScalar(s)},
  /* 젓가락: 오른손에 쥔 것 */
  chop(){if(this.stick_){if(!this.sm)this.sm=this.attach(0,'sticks')}else if(this.sm){this.sm.parent?.remove(this.sm);this.sm.traverse(m=>m.geometry?.dispose());this.sm=null}this.stick_=false}
});

/* ── 돌리기 ── */
const LOCKS=new Map();
function lockers(dt){for(const i of items)if(i.t==='locker'&&!LOCKS.has(i.id)){const g=new THREE.Group();g.name='locks';scene.add(g);LOCKS.set(i.id,{g,key:null,open:new Map()})}
  for(const[id,L]of LOCKS){const i=byId(id);if(!i||i.t!=='locker'){scene.remove(L.g);drop(L.g);LOCKS.delete(id);continue}
    L.g.visible=seen_(i.lv)&&!(held&&held.ids.has(id));L.g.position.set(X(i.x),floorY(i.lv),Z(i.z));L.g.rotation.y=i.a;
    for(const p of folk){const u=p.u;if(p.mode==='use'&&u?.i===i&&u.slot!=null&&u.door>.004){const d=L.open.get(u.slot)||L.open.set(u.slot,{}).get(u.slot);d.p=p;d.k=u.door;d.t=NOW}}
    /* 눌러서 들여다보는 칸. 그 칸이나 옆 칸을 쓰러 온 사람이 있으면 닫고 비켜 주었다가 다시 엶 */for(const[n,q]of PEEP){if(q.i!==id)continue;const x=lockX(q.s),busy=folk.some(o=>o.lk?.i===i&&nextTo(o.lk.x,{x}))||lineAt(i).some(e=>nextTo(e.x,{x})),to=q.on&&!busy?LK.wide:0;q.k+=THREE.MathUtils.clamp(to-q.k,-dt*2.6,dt*(1+1.6*smooth(0,.7,q.k)));if(q.k<.005&&!to){if(!q.on)PEEP.delete(n);continue}const d=L.open.get(q.s)||L.open.set(q.s,{}).get(q.s);if(d.t===NOW){q.k=0;continue}d.p=slotOwner(i,q.s);d.k=q.k;d.t=NOW}
    for(const[s,d]of L.open){/* 쓰던 사람이 불려 가면 문은 저절로 닫힘 */if(d.t!==NOW&&(d.k-=dt*2.4)<=.01){L.open.delete(s);if(d.g){L.g.remove(d.g);drop(d.g)}continue}
      const p=d.p,K=p?.lock,kit_=p?.kit?.in==='lock'&&!p.kd,key=p?p.id+(K?.bag?'b':'')+(K?.coat?'c':'')+(kit_?'k'+p.kit.n:''):'',kc=key+'|'+(i.c||'');if(d.key!==kc){if(d.g){L.g.remove(d.g);drop(d.g)}d.key=kc;d.g=new THREE.Group();const b=new Batch();lockLeaf(at(b,0,0,0),-LK.leaf/2,0,0,s,i);d.leaf=b.build();d.leaf.position.set(lockX(s)+.165,lockY(s),LK.z);d.g.add(d.leaf);if(key){const q=new Batch();if(K?.bag)bagMake(at(q,lockX(s)+LK.bag,lockY(s)+gripH(bagOf(p).k)+.004,.045,Math.PI/2),p);if(kit_)bundle_(q,p,rackM(s,p.kit.k));shelfMake(q,p,lockX(s),lockY(s));if(K?.coat)coatMake(at(q,lockX(s)+.05,lockY(s)+LK.hook,.02,0),p);d.g.add(q.build())}L.g.add(d.g)}
      d.leaf.rotation.y=d.k}
    plates(i,L);
    const key=[...L.open.keys()].sort().join()+'|'+(i.c||'');if(key!==L.key){L.key=key;if(L.shut){L.g.remove(L.shut);drop(L.shut)}const b=new Batch(),o=at(b,0,0,0);for(let s=0;s<16;s++)if(!L.open.has(s))lockLeaf(o,lockX(s),lockY(s),LK.z,s,i);L.shut=b.build();L.g.add(L.shut)}}}
/* 문에 붙은 이름. 가까이 볼 때만 그리고, 임자가 바뀌면 다시 씀 */
const nameTag=p=>p?p.info?.name||STAFF[folk.indexOf(p)]?.[0]||'':'';
function plates(i,L){const on=cam.h<9&&L.g.visible;if(L.tag)L.tag.visible=on;if(!on)return;const names=[];for(let s=0;s<16;s++)names.push(nameTag(slotOwner(i,s)));const key=names.join()+'|'+[...L.open.keys()].sort().join();
  if(!L.tag||L.tkey!==key){L.tkey=key;if(!L.cv){L.cv=document.createElement('canvas');L.cv.width=1024;L.cv.height=320;L.tx=new THREE.CanvasTexture(L.cv);L.tx.colorSpace=THREE.SRGBColorSpace;L.tx.anisotropy=4;L.tag=new THREE.Group();L.g.add(L.tag)}
    const g=L.cv.getContext('2d');g.clearRect(0,0,1024,320);g.fillStyle='#4a453f';g.textAlign='center';g.textBaseline='middle';names.forEach((n,s)=>{let z=56;do g.font=`600 ${z}px 'Noto Sans KR',sans-serif`;while(g.measureText(n).width>236&&(z-=4)>20);g.fillText(n,s%4*256+128,(s>>2)*80+43)});L.tx.needsUpdate=true;
    for(const m of[...L.tag.children]){L.tag.remove(m);m.geometry.dispose()}for(let s=0;s<16;s++)if(names[s]){const q=new THREE.PlaneGeometry(.108,.0338),u=q.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(s%4+u.getX(k))/4,1-((s>>2)+1-u.getY(k))/4);const m=new THREE.Mesh(q.translate(.02-LK.leaf/2,LK.h-.097,.0142),L.tm??=toon({map:L.tx,transparent:true,depthWrite:false}));m.renderOrder=1;m.position.set(lockX(s)+.165,lockY(s),LK.z);m.userData.s=s;L.tag.add(m)}}
  for(const m of L.tag.children)m.rotation.y=L.open.get(m.userData.s)?.k||0}
/* 외투를 입고 벗는 순간. 새로 지은 몸이 같은 장면에서 바로 자세를 잡도록 tick 앞에서 부름 */
function robe(p){barefoot(p);if(p.redo!=null){const on=p.redo;p.redo=null;if(on!==!!p.coat||on!==!!p.sp.outer)p.outer(on)}else if(p.coat&&!p.sp.outer&&!p.wet)p.outer(true)}
function dayRun(dt){lockers(dt);stalls(dt);const m=minuteNow();arrivals(m);
  for(const p of folk){if(p.nr_)p.path&&p.goal_===p.lkG?p.nearing():p.nr_=null;if(p.lk&&(p.away||p.path?p.away||p.goal_!==p.lkG:!(p.mode==='use'&&p.u?.i===p.lk.i)))p.lk=null;p.lock??={bag:!p.away,coat:!p.away&&coatDay(p)};
    if(p.away){if(p.duty==='off')p.trip=p.due=null;continue}
    if(p.chg?.wc)toileting(p,dt);else p.hid=false;
    const w=wcDay(p);if(w.n<w.L.length&&m>=w.L[w.n]){w.n++;if(!p.asleep)p.need=1}}}
