/* 새 사옥 — 저마다의 물건.
   일감(태블릿 · 서류철 · 수첩)과 휴대폰은 임자가 있고, 언제나 한 곳에만 있음: 캐비닛 · 가방 · 손 · 놓아 둔 자리.
   아침에 제 캐비닛에서 꺼내 책상에 놓고, 회의에는 들고 갔다가 가져오고, 저녁에 도로 넣음. 잔업이 있는 날에는 가방에 넣어 집에 가져갔다 옴.
   휴대폰은 앉으면 책상에 꺼내 놓고 일어설 때 챙김. 프린터에서 가져온 종이는 제 일감 위에 얹혔다가 건네거나 버림.
   kit 일감 {k 종류, n 위에 얹힌 종이 수, in 'lock' 캐비닛 | 'bag' 가방 | null, at 놓인 자리(in 도 at 도 없으면 왼손)} · ph_ 휴대폰이 놓인 자리(null 이면 주머니)
   dv 앉은 자리에서 놓고 집는 동작 {k put|get, o kit|ph|pp, t}
   ppr 왼손에 든 종이 한 장. 프린터에서 나온 것이나 일감 위에서 집은 것만 있음 · hov 건네는 중 {a 주는 사람, b 받는 사람, t} · rcv 받는 쪽에서 본 같은 것 */
'use strict';
Object.assign(USING,{kitin:'물건 넣어 두는 중',kitout:'물건 꺼내는 중'});
Object.assign(HOWS,{kitin:['grip','tray'],kitout:['grip','tray']});
Object.assign(USEFEEL,{kitin:'rest',kitout:'rest'});

/* 사람마다: 일감, 그 색, 휴대폰 색, 캐비닛 선반에 두고 다니는 것(왼쪽 · 오른쪽)과 그 색 */
const OWN={hunt:['file','#6f8471','#39434a','cap:#7d8a63 flask:#5d6f78'],chart:['tab','#a9bcc4','#d9d4c8','ruler:#d9b98d book:#8c9a86'],past:['file','#c2a37e','#8a5f4c','album:#a8705a book:#7f8f97'],value:['file','#8f9fa6','#c9b49a','calc:#d8d3c6 umb:#6b7a80'],flow:['note','#d9a083','#a9c3b2','radio:#c9826b pouch:#e3cfae'],
  scout:['tab','#d98f6a','#4c6a78','shoes:#e8e6df towel:#9db9c4'],trend:['tab','#8fb3a5','#e6e2d8','phones:#f0eee8 cam:#4a5053'],lead:['file','#4f5d6b','#2f3437','flask:#7d9a8c cap:#4f5d6b'],trade:['note','#5f6f7c','#4a4e52','phones:#4a5053 clock:#d9b98d'],risk:['file','#7c6a5e','#6f7674','umb:#4a5560 book:#9a8b74'],
  audit:['note','#a8564a','#ece7dc','book:#8b7a86 pouch:#c5cbb8'],tester:['tab','#565d63','#2f3437','phones:#565d63 spk:#8a7a66'],sec:['note','#d9b46a','#efd9cf','bloom:#d99a86 pouch:#cfd9c8'],chief:['tab','#c9b7a0','#d8dcd8','book:#7f9188 towel:#eadfce'],boss:['file','#3f4a45','#3b4043','book:#8a6b52 cap:#e6e0d2']};
const OWNC=['#8f9fa6','#c2a37e','#8fb3a5','#d98f6a','#6f8471'],ownOf=p=>OWN[p?.id]||['note',OWNC[hashOf(p?.id||'x')%5],['#3f4a52','#d9d4c8','#8a5f4c'][hashOf((p?.id||'x')+'p')%3],'book:#8c9a86 pouch:#d8d3c6'];
/* 일감의 크기: 너비, 높이, 두께(가운데에서 뒤 · 앞), 모서리 */
const KITS={tab:{w:.178,h:.247,b:.0045,f:.004,r:.012},file:{w:.226,h:.316,b:.003,f:.0085,r:.004},note:{w:.152,h:.214,b:.004,f:.0075,r:.006}},SHEET4={w:.21,h:.297,b:.0008,f:.0008,r:.001},PHONE4={w:.074,h:.152,b:.0043,f:.0045,r:.0095},isKit=k=>k in KITS;
let OWNER_=null;/* 지금 물건을 짓는 사람 */
/* 모서리가 둥근 얇은 판 */
function plate_(w,h,d,r){const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:4}).translate(0,0,-d/2)}
/* 얇은 물건의 윤곽: 둘레의 점마다 바깥을 보는 결을 하나로 모아, 어느 쪽에서 보아도 선이 끊기지 않음 */
function rimOf({w,h,b,f,r}){const z0=(f-b)/2,g=plate_(w,h,b+f,r).translate(0,0,z0),p=g.attributes.position,n=g.attributes.normal,x=w/2-r,y=h/2-r;for(let i=0;i<p.count;i++){const a=V(p.getX(i)-K_(p.getX(i),-x,x),p.getY(i)-K_(p.getY(i),-y,y),0).normalize();a.z=Math.sign(p.getZ(i)-z0)*.7;a.normalize();n.setXYZ(i,a.x,a.y,a.z)}return g}
const rimIn=k=>{const m=new THREE.Mesh(rimOf(k==='phone'||k==='call'?PHONE4:k==='sheet'?SHEET4:KITS[k]),INKP);m.name='ink';return m};
/* 앞면이 z, 위가 y. 앞은 화면이나 종이, 뒤는 제 색의 판 */
const kitMake=(b,k,c,M=I4,lit)=>{const S=KITS[k],to=(x,y,z)=>M.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)),bx=(w,h,d,x,y,z,col)=>b.add(new THREE.BoxGeometry(w,h,d),to(x,y,z),col,0),pl=(w,h,d,r,x,y,z,col)=>b.add(plate_(w,h,d,r),to(x,y,z),col,0),D=mixC(c,'#2c2a2a',.3);
  /* 태블릿: 화면은 가로로 눕혀 놓고 볼 때 바로 보임 */if(k==='tab'){pl(S.w,S.h,.0055,.012,0,0,-.0018,c);pl(S.w-.008,S.h-.008,.003,.009,0,0,.0018,'#3b4144');bx(S.w-.024,S.h-.026,.0008,0,0,.0036,lit?'@#e3eef0':'#5b656a');if(lit){for(let i=0;i<5;i++)bx(.0055,i%3?.085:.11,.0006,-.052+i*.019,-.05-(i%3?.0125:0),.0043,i%2?'#a9bcbf':'#8fb3a5');for(let i=0;i<7;i++){const u=.02+.045*Math.abs(Math.sin(i*1.7+1));bx(u,.0085,.0006,-.055+u/2,.02+i*.0125,.0043,i%3?'#8fb3a5':'#d99a86')}}bx(.026,.026,.002,.062,.098,-.0052,D)}
  else if(k==='file'){pl(S.w,S.h,.004,S.r,0,0,-.001,c);bx(.21,.296,.0055,0,-.006,.0037,'#fbfaf5');for(let i=0;i<9;i++)bx(i%4===3?.1:.155,.0042,.0006,i%4===3?-.0275:0,.092-i*.0205,.0068,i?'#b6c1c4':'#6f8791');bx(.155,.05,.0006,0,-.118,.0068,'#dfe6e4');bx(.092,.02,.006,0,.143,.0055,'#aab1ae');bx(.05,.012,.009,0,.155,.0045,'#8f9794')}
  else{pl(S.w,S.h,.003,S.r,0,0,-.0025,c);bx(S.w-.006,S.h-.012,.0065,0,-.004,.0022,'#f8f4e9');for(let i=0;i<8;i++)bx(i%3===1?.07:.108,.0036,.0006,i%3===1?-.019:0,.052-i*.0185,.0058,i%4===3?mixC(c,'#ffffff',.25):'#bfc6c2');for(let i=0;i<7;i++)bx(.005,.012,.0115,-.057+i*.019,.102,.0012,'#8f9794')}};
const phoneMake=(b,c,M=I4,lit)=>{const to=(x,y,z)=>M.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)),bx=(w,h,d,x,y,z,col)=>b.add(new THREE.BoxGeometry(w,h,d),to(x,y,z),col,0);b.add(plate_(.074,.152,.0062,.0095),to(0,0,-.0012),c,0);b.add(plate_(.07,.148,.0024,.008),to(0,0,.0031),'#33383a',0);bx(.064,.139,.0008,0,0,.0046,lit?'@#dfe9ea':'#4d5558');if(lit)for(let i=0;i<5;i++)bx(i%2?.036:.05,.0065,.0006,i%2?-.008:0,.045-i*.02,.0053,i%2?'#a9bcbf':'#c3d2d3');bx(.022,.026,.003,-.019,.046,-.0052,mixC(c,'#2c2a2a',.35))};
MADE.paper=b=>sheetMake(b,I4);MADE.paper.more=m=>m.add(rimIn('sheet'));MADE.phone=b=>phoneMake(b,ownOf(OWNER_)[2],I4,1);MADE.phone.more=m=>m.add(rimIn('phone'));MADE.call=MADE.phone;
for(const k in KITS){MADE[k]=b=>{const n=OWNER_?.kit?.n||0;kitMake(b,k,ownOf(OWNER_)[1],I4,OWNER_?.kitlit&&!n);sheets_(b,k,n,I4)};MADE[k].more=m=>m.add(rimIn(k))}
/* 손바닥에 얹거나 배에 대어 안는 것. 엄지 쪽이 물건의 위. 손가락은 판을 따라 곧게 펴서 앞으로 비치지 않음 */
GRIP.slab=[-.34,-.2,-.32,-.18,.3,-.25,.1,.25];Object.assign(HELD,{tab:{y:[1,0,0],z:[0,0,1],o:[0,.128,.0235],how:'slab'},file:{y:[1,0,0],z:[0,0,1],o:[0,.15,.022],how:'slab'},note:{y:[1,0,0],z:[0,0,1],o:[0,.118,.023],how:'slab'},leaf:{y:[1,0,0],z:[0,0,1],o:[0,.128,.028],how:'slab'}});

/* ── 있을 자리 ── 놓인 물건은 {x,y,z 세상 좌표, a 물건 위쪽이 보는 방향, lv}. 앞면은 언제나 위로 */
const flatQ=a=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-Math.cos(a),0,Math.sin(a)),V(Math.sin(a),0,Math.cos(a)),V(0,1,0))),poseQ=(N,L)=>{const n=N.clone().normalize(),l=L.clone().addScaledVector(n,-L.dot(n)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(l,n),l,n))};
/* 책상에서: 휴대폰은 자판 바로 왼쪽에 세로로, 일감은 그 왼쪽에 가로로 눕혀 둠(dx 오른쪽, dz 몸 쪽. 자판 가운데에서) */
function deskSpot(p,o){const h=mugHome(p);if(!h)return null;const i=h.i;let b=null,bd=.8;for(const q of DESKS[i.lv]?.L||[]){if(!q.m)continue;const d=Math.hypot(q.px-i.x,q.pz-i.z);if(d<bd){bd=d;b=q}}if(!b)return null;const S=o==='ph'?null:KITS[p.kit?.k||ownOf(p)[0]],[dx,dz]=S?[-.316-S.h/2,.12-S.w/2]:[-.264,.018],x=dx-.31,z=dz-.005,c=Math.cos(b.a),s=Math.sin(b.a);
  return{x:X(b.m.x+x*c+z*s),y:floorY(i.lv)+b.m.y+(S?S.b:PHONE4.b)+.0012,z:Z(b.m.z-x*s+z*c),a:b.a+(S?-Math.PI/2:Math.PI),lv:i.lv,home:1}}
/* 회의 탁자에서: 제 앞에 바로 읽히게 */
const tableSpot=(p,S_)=>{const k=KITS[p.kit.k],f=.36+k.h/2,a=S_.a,r=-.05;return{x:S_.x+Math.sin(a)*f-Math.cos(a)*r,y:floorY(S_.lv)+p.tb+k.b+.0012,z:S_.z+Math.cos(a)*f+Math.sin(a)*r,a:a+.12,lv:S_.lv}};
const atWork=()=>{const m=minuteNow();return m>=450&&m<1110};
/* 처음 한 번: 일하는 때면 책상에, 아니면 캐비닛에 있던 것으로 봄 */
function kitInit(p){if(p.kit||p.kit===null&&(p.solo||NOW<p.kt9))return;const h=byId(p.home)&&mugHome(p);if(!h||p.solo){/* 책상이 생기면 그때 */p.kt9=NOW+3;p.kit=null;p.ph_=null;return}p.kit={k:ownOf(p)[0],n:hashOf(p.id+dayKey())%3,in:null,at:null};p.ph_=null;const D=p.duty;if(p.away)p.kit.in=homework(p)?'bag':'lock';else if(D==='off'||D!=='work'&&D!=='meet'&&!atWork())p.kit.in='lock';else{p.kit.at=deskSpot(p,'kit');if(p.mode==='sit'&&p.seat?.id===p.home)p.ph_=deskSpot(p,'ph')}}
/* 잔업을 집에 가져가는 사람: 주마다 다름 */
function homework(p){return hashOf(p.id+'wk'+(kstNow().getTime()/6048e5|0))%100<45}
Object.defineProperties(Person.prototype,{kitted:{get(){const k=this.kit;return!!k&&!k.in&&!k.at}}});

/* ── 놓인 물건 그리기 ── 바뀔 때만 한 덩어리로 다시 지음 */
const OWNG=new THREE.Group(),FLATM=new THREE.Matrix4();let ownK='';OWNG.name='own';
const matOf_=(P,Q)=>new THREE.Matrix4().compose(P,Q,V(1,1,1));
/* 일감과 그 위의 종이 */function bundle_(b,p,M,lit){const k=p.kit;kitMake(b,k.k,ownOf(p)[1],M,lit&&!k.n);sheets_(b,k.k,k.n,M)}
const SHAT=[[.05,.004,-.004],[-.035,-.006,.005],[.02,.007,.002],[-.06,0,-.006]];/* 틀어진 각, 옆 · 위로 어긋난 만큼 */
function sheets_(b,k,n,M){const S=KITS[k];for(let j=0;j<Math.min(4,n||0);j++){const[r,x,y]=SHAT[j];sheetMake(b,M.clone().multiply(new THREE.Matrix4().makeRotationZ(r)).multiply(new THREE.Matrix4().makeTranslation(x,y,S.f+.0013+j*.0016)),j)}}
/* 놓인 일감 위 j 번째 종이의 자리 */
const sheetAt=(p,j)=>{const W=p.kit.at,S=KITS[p.kit.k],[r,x,y]=SHAT[Math.min(3,j)],a=W.a+r;return{...W,a,x:W.x-Math.cos(a)*x+Math.sin(a)*y,z:W.z+Math.sin(a)*x+Math.cos(a)*y,y:W.y+S.f+.0013+Math.min(3,j)*.0016}};
function sheetMake(b,M,j=0){const to=(x,y,z)=>M.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)),bx=(w,h,x,y,c)=>b.add(new THREE.BoxGeometry(w,h,.0004),to(x,y,.0008),c,0);b.add(new THREE.BoxGeometry(SHEET4.w,SHEET4.h,.0012),to(0,0,0),j%2?'#f4f2ec':'#fdfcf8',0);bx(.1,.008,-.03,.112,'#6f8791');for(let i=0;i<8;i++)bx(i%3===2?.1:.155,.0045,i%3===2?-.0275:0,.085-i*.019,'#b6c1c4');bx(.155,.062,0,-.128,j%2?'#e9dfd0':'#dfe6e4')}
/* 놓인 물건의 윤곽을 한 덩어리에 더함 */
const RIMG=new Map(),rimG=k=>{let g=RIMG.get(k);if(!g){g=rimOf(k==='phone'?PHONE4:k==='sheet'?SHEET4:KITS[k]);g=g.index?g.toNonIndexed():g;RIMG.set(k,g)}return g};
function rimsOf(L){const P=[],N=[],v=V(),n3=new THREE.Matrix3();for(const[k,M]of L){const g=rimG(k),p=g.attributes.position,n=g.attributes.normal;n3.getNormalMatrix(M);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
function ownRun(dt,t){let sig='';const L=[];for(const p of folk){kitInit(p);ownCare(p);const k=p.kit;if(!k)continue;
    /* 끌고 있는 책상의 것은 잠깐 뺌 */const W=k.at,q=p.ph_,d=p.dv,show=W=>W&&seen_(W.lv)&&!(held&&p.home&&W.home&&(held.ids.has(p.home)));
    if(show(W)&&d?.o!=='kit'){const s='k'+p.id+k.k+k.n+(p.kitlit?1:0)+ownOf(p)[1]+W.x.toFixed(3)+W.y.toFixed(3)+W.z.toFixed(3)+W.a.toFixed(2);sig+=s+';';L.push([p,'kit',W])}
    if(show(q)&&d?.o!=='ph'&&!p.fd?.free&&p.pn!=='phone'){sig+='p'+p.id+ownOf(p)[2]+q.x.toFixed(3)+q.y.toFixed(3)+q.z.toFixed(3)+q.a.toFixed(2)+(p.ding>0?1:0)+';';L.push([p,'ph',q])}}
  if(sig!==ownK){ownK=sig;if(!OWNG.parent)scene.add(OWNG);for(const m of[...OWNG.children]){OWNG.remove(m);m.geometry.dispose()}if(L.length){const b=new Batch(),R=[];for(const[p,o,W]of L){const M=matOf_(V(W.x,W.y,W.z),flatQ(W.a));if(o==='kit'){bundle_(b,p,M,p.kitlit);R.push([p.kit.k,M])}else{phoneMake(b,ownOf(p)[2],M,p.ding>0);R.push(['phone',M])}}const g=b.build();for(const m of[...g.children]){m.frustumCulled=false;OWNG.add(m)}const h=new THREE.Mesh(rimsOf(R),INKS);h.name='ink';h.frustumCulled=false;OWNG.add(h)}}
  for(const p of folk)for(const d of[p.dv,p.fd,p.kd,p.pd])if(d?.free&&d.P)loose_(p,d)}
/* 손을 떠나는 동안과 손에 들어오는 동안의 물건: 놓인 자리 P 와 손에 붙은 자리 사이(h) */
function loose_(p,d){if(!p.g.visible||p.away||!seen_(p.lvNow()))return;const kind=d.kind,key='own'+p.id+d.o,sg=kind+(d.o==='kit'?p.kit.n+ownOf(p)[1]+(p.kitlit?1:0):ownOf(p)[2]);let m=ELS.get(key);if(m&&m.sg!==sg){scene.remove(m);drop(m);ELS.delete(key)}m=elem(key,()=>{const b=new Batch();if(d.o==='ph')phoneMake(b,ownOf(p)[2],I4,1);else if(d.o==='pp')sheetMake(b,I4);else bundle_(b,p,I4,p.kitlit);const g=b.build(),h=new THREE.Mesh(rimG(kind),INKP);h.name='ink';h.keep=1;g.add(h);g.matrixAutoUpdate=false;g.traverse(q=>q.frustumCulled=false);return g});m.sg=sg;const ha=p.arm[1][3];ha.updateWorldMatrix(true,false);m.matrix.copy(ha.matrixWorld).multiply(locH(p,kind)).decompose(PA_,PQ_,PS_);const h=d.h??1;if(h<1){PA_.lerp(d.P.C,1-h);PQ_.slerp(poseQ(d.P.N,d.P.L),1-h);PS_.lerp(V(1,1,1),1-h)}m.matrix.compose(PA_,PQ_,PS_);m.matrixWorldNeedsUpdate=true}

/* ── 안고 다니기, 놓고 집기 ── */
const mixP_=(A,B,k)=>{const q=poseQ(A.N,A.L).slerp(poseQ(B.N,B.L),k);return{C:A.C.clone().lerp(B.C,k),N:V(0,0,1).applyQuaternion(q),L:V(0,1,0).applyQuaternion(q),q}},upV=()=>V(0,1,0),LEFTP=[.5,-1,-.3];
Object.assign(Person.prototype,{
  /* 왼팔로 배에 대어 안은 자리: 가운데 C, 앞면 N, 위쪽 L */
  hug_(){const S=KITS[this.kit.k],c=this.chest;c.updateWorldMatrix(true,false);const D=(x,y,z)=>V(x,y,z).transformDirection(c.matrixWorld);return{C:c.localToWorld(V(.03,-.005,this.tum+.014+S.f)),N:D(.12,-.1,-1),L:D(.06,1,-.1)}},
  /* 앉아서 들고 있는 자리 */
  held_(S_){const k=this.k;return{C:this.at3_(.27*k,-.13*k,S_.h+.33),N:this.dir(-.42,.12,.9),L:this.dir(.4,-.9,.12)}},
  at3_(f,r,y){return this.g.position.clone().add(this.dir(f,r,y))},
  lifted_(){const u=this.sitK,H=this.hug_();return u<=0?H:mixP_(H,this.held_(this.sn),smooth(.1,.95,u))},
  /* 놓인 일감 W 를 듦. s 0 손을 뻗기 시작 · .72 손에 얹힘 · 1.35 자세 A 까지 다 듦. 내려놓을 때는 거꾸로: 먼 쪽 끝이 먼저 닿고, 손이 몸 쪽으로 빠져나옴 */
  liftKit(d,W,s,A,kind=this.kit.k){const S=kind==='sheet'?SHEET4:KITS[kind],L=V(Math.sin(W.a),0,Math.cos(W.a)),F=V().crossVectors(L,upV()),h=S.w/2,th=.29,on=o=>({C:V(W.x,W.y,W.z).addScaledVector(F,h*(1-Math.cos(o))).add(V(0,h*Math.sin(o),0)),N:V(0,Math.cos(o),0).addScaledVector(F,Math.sin(o)),L}),P=on(th*smooth(.4,.72,s)),B=on(th),g=smooth(.74,1.35,s),H=g>0?mixP_(B,A,g):B,C=H.C.clone().addScaledVector(F,-.21*(1-smooth(.26,.72,s)));C.y+=.035*Math.sin(Math.PI*g)+.02*(1-smooth(.1,.4,s));/* 빈손은 엎었다가, 물건 밑으로 들어가며 손바닥을 위로 돌림 */const tw=1.5*(1-smooth(.06,.4,s)),N=H.N.clone().multiplyScalar(Math.cos(tw)).addScaledVector(H.L,-Math.sin(tw)),L1=H.L.clone().multiplyScalar(Math.cos(tw)).addScaledVector(H.N,Math.sin(tw));
    this.spread(1,isKit(kind)?kind:'leaf',C,N,L1,smooth(0,.3,s),undefined,V(...LEFTP));d.free=1;d.P=P;d.h=smooth(.7,.86,s);d.kind=kind;this.prop();this.chest.rotation.x+=.1*smooth(0,.4,s)*(1-smooth(.8,1.3,s))},
  /* 놓인 휴대폰을 위에서 덮어 집음. s 0 ~ .5 손을 뻗음 · 1.3 A 까지 다 듦 */
  liftPh(d,W,s,A,k=1){const hn=this.hn*this.k,L=V(Math.sin(W.a),0,Math.cos(W.a)),T_=V(W.x,W.y,W.z),w0=T_.clone().addScaledVector(L,-.094*hn).add(V(0,.036+(this.hn-1)*.014,0)),g=smooth(.58,1.3,s),q=poseQ(A.N,A.L),l=V(0,1,0).applyQuaternion(q),n=V(0,0,1).applyQuaternion(q),[a,b]=HELD.phone.y,F1=l.clone().multiplyScalar(b).addScaledVector(V().crossVectors(n,l),-a),w1=this.wristAt(1,'phone',A.C,F1,n),R=w0.clone().lerp(w1,g),F=L.clone().addScaledVector(upV(),-.12).lerp(F1,g),P=V(0,-1,0).addScaledVector(this.dir(0,1,0),.9*Math.sin(Math.PI*g)).lerp(n,g),e=smooth(0,.42,s)*k;R.y+=.045*Math.sin(Math.PI*g)+.03*(1-smooth(.12,.46,s));
    this.hold2(1,R,e,V(...LEFTP),g>.4?'phone':'mouse');this.aim(1,F,P,e);d.free=1;d.kind='phone';d.P={C:T_.add(R.clone().sub(w0).multiplyScalar(s>.5?1:0)),N:upV(),L};d.h=smooth(.62,1.12,s);this.prop()},
  /* 휴대폰을 넣어 두는 자리: 앉아 있을 때의 옆 주머니 */
  pocket_(S_){const k=this.k;return{C:this.at3_(.13*k,-.2*k,S_.h+.27),N:this.dir(.2,1,.2),L:this.dir(.1,-.15,1)}},
  faceP_(){const C=this.facing(),n=this.headAt(V(0,.05,.06)).sub(C).normalize();return{C,N:n,L:this.dir(.42,-.1,1)}},
  /* 앉으면 일감과 휴대폰을 내려놓고, 일어설 때 챙김. 장면의 끝에서 불러 왼손을 맡음 */
  keeps(dt,t){this.pd=null;const k=this.kit;if(!k||this.solo||this.away||this.kd?.free)return;const u=this.sitK,S_=this.sn,at=this.desk&&this.seat?.id===this.home,own=at&&this.act.k==='own';let d=this.dv;if(u<1||this.got&&this.left>6)this.ps_=this.got=0;/* 일어서려다 손님이 와서 더 앉아 있으면 도로 내려놓음 */if(this.hov)this.hands2(dt);if(this.rcv&&this.takes2())return;
    if(d&&(u<1||this.mode!=='sit')){/* 갑자기 일어나게 되면 하던 것을 마친 셈으로 */this.dvEnd();d=null}
    if(!d&&u===1&&this.mode==='sit'&&(!this.cs||this.cs.r>=1)&&!this.got&&!this.cv&&!this.fn_&&!this.tel&&!this.food&&!this.box&&!this.giv&&!this.tome&&(this.ps_=(this.ps_||0)+dt)>(this.rcv===0?0:.35)){this.rcv=null;
      if(this.ppr){if(at&&k.at?.home)d=this.dv={k:'put',o:'pp',t:0,W:sheetAt(this,k.n||0)}}else if(own){/* 일감을 들고 봄 */if(k.at?.home&&this.act.t>2)d=this.dv={k:'get',o:'kit',t:0,W:k.at}}else if(this.kitted){const W=at?deskSpot(this,'kit'):this.tb>.6&&this.tb<.9?tableSpot(this,S_):null;if(W)d=this.dv={k:'put',o:'kit',t:0,W}}else if(at&&!this.ph_&&!this.cupped){const W=deskSpot(this,'ph');if(W)d=this.dv={k:'put',o:'ph',t:0,W}}if(d)this.ps_=0}
    if(d){d.t+=dt;const T_=d.o==='ph'?1.66:1.35,s=d.k==='put'?T_-d.t:d.t;if(d.o==='ph'){this.liftPh(d,d.W,s,this.pocket_(S_),1-smooth(1.3,1.66,s));if(s>1.3)d.free=0}else this.liftKit(d,d.W,s,this.held_(S_),d.o==='pp'?'sheet':k.k);if(d.t>=T_)this.dvEnd();return}
    if(this.kitted&&!this.asleep){const A=this.lifted_();if(own&&u===1)this.studies(A,dt,t);this.spread(1,k.k,A.C,A.N,A.L,1,undefined,V(...LEFTP));this.prop(k.k)}
    else if(this.ppr&&u>0&&!this.asleep){const A=mixP_(this.page_(),this.held_(S_),smooth(.1,.95,u));this.holdS(A,'paper','leaf',smooth(0,.7,u),1);this.pd={o:'pp',kind:'sheet',free:1,h:0,P:A};this.prop()}},
  /* 서서 종이를 보는 자리 */
  page_(){return{C:this.at3_(.29,-.02,1.1*this.k),N:this.dir(-.62,-.05,.75),L:this.dir(.72,.12,.66)}},
  /* 종이 한 장을 쥐는 손: paper 서서 볼 때 · leaf 밑을 받칠 때 · far 위쪽 끝(주는 사람) · low 아래쪽 끝(받는 사람). a 에서 b 로 g 만큼 바꿔 쥠 */
  gripOf(how,A){const q=poseQ(A.N,A.L),n=V(0,0,1).applyQuaternion(q),l=V(0,1,0).applyQuaternion(q);if(how==='far'||how==='low'){const e=how==='far'?1:-1;return[A.C.clone().addScaledVector(l,e*(.1485+.118*this.hn*this.k)).addScaledVector(n,-.028),l.clone().multiplyScalar(-e),n]}const[a,b]=HELD[how].y,F=l.clone().multiplyScalar(b).addScaledVector(V().crossVectors(n,l),-this.arm[1][2]*a);return[this.wristAt(1,how,A.C,F,n),F,n]},
  holdS(A,a,b,g,k){const[W,F,P]=this.gripOf(a,A);if(g>0){const[w,f]=this.gripOf(b,A);W.lerp(w,g);F.lerp(f,g)}this.hold2(1,W,k,V(...LEFTP),(g>.5?b:a)==='paper'?'paper':'slab');this.aim(1,F,P,k)},
  /* 앉은 채 일감을 들고 봄: 태블릿은 오른손으로 넘기고, 수첩에는 적고, 서류는 끝을 잡고 읽음 */
  studies(A,dt,t){const k=this.kit.k,q=poseQ(A.N,A.L),n=V(0,0,1).applyQuaternion(q),l=V(0,1,0).applyQuaternion(q),x=V().crossVectors(l,n),w=this.st2=Math.min(1,(this.st2||0)+dt*1.6),e=smooth(0,1,w),u=t*1.1+this.seed;/* 세로로 든 것의 아래가 l 의 반대쪽 */
    if(k==='file'){this.grab(0,'tip',A.C.clone().addScaledVector(x,.085).addScaledVector(l,-.1+.012*Math.sin(u)).addScaledVector(n,.012),n.clone().multiplyScalar(-.35).addScaledVector(x,-.75).addScaledVector(l,.5),n.clone().multiplyScalar(-.9).addScaledVector(x,-.2),e,'paper',V(-.4,-1,-.3));return}
    const v=k==='tab'?[.03+.05*Math.sin(u*.7),.07*Math.sin(u*1.9)*(Math.sin(u*.6)>0?1:.2),.008+.014*Math.max(0,-Math.sin(u*1.9))]:[-.045+.09*((u*.9)%1),.06-.0185*(Math.floor(u*.9)%6),.012+.02*smooth(.9,1,(u*.9)%1)],C=A.C.clone().addScaledVector(x,v[0]).addScaledVector(l,v[1]).addScaledVector(n,v[2]+KITS[k].f);
    if(k==='note'){this.pen_=true;this.grab(0,'pen',C.addScaledVector(n,.055).addScaledVector(l,-.03).addScaledVector(x,.03),n.clone().multiplyScalar(-.55).addScaledVector(x,-.55).addScaledVector(l,.62),n.clone().multiplyScalar(-.8).addScaledVector(x,-.35),e,'write',V(-.4,-1,-.3))}else this.grab(0,'tip',C,n.clone().multiplyScalar(-.46).addScaledVector(x,-.5).addScaledVector(l,.72),n.clone().multiplyScalar(-.85).addScaledVector(l,-.3).addScaledVector(x,-.35),e,undefined,V(-.4,-1,-.3))},
  /* 받을 수 있는 사람: 제 책상에 앉아 있고, 왼손이 비었고, 일감이 책상에 있음 */
  ready2(){const k=this.kit;return this.mode==='sit'&&this.sitK===1&&this.seat?.id===this.home&&!!k?.at?.home&&(k.n||0)<4&&!this.dv&&!this.ppr&&!this.rcv&&!this.hov&&!this.tel&&!this.fn_&&!this.food&&!this.giv&&!this.cupped&&!this.cv&&!this.asleep&&!this.tome&&!this.box&&(!this.cs||this.cs.r>=1)},
  /* 건네기: 1.2초에 손을 옮김. 받는 사람 쪽에서 바로 읽히게 위쪽을 내 쪽으로 돌려 줌 */
  hands2(dt){const H=this.hov,o=H.b;if(this.mode!=='talk'||this.host!==o||o.mode!=='sit'||o.away||!H.t&&(H.w=(H.w||0)+dt)>6){this.hov=null;if(o.rcv===H)o.rcv=null;return}
    if(!H.t){if(Math.abs(turn_(this.toward(o)-this.g.rotation.y))>.3||!o.ready2())return;const a=this.g.position,b=o.at3_(.22,-.3,0),d=V(b.x-a.x,0,b.z-a.z),D=d.length();if(D<.42||D>1.05){this.hov=null;return}d.normalize();H.M={C:V(a.x,floorY(this.lvNow())+.99,a.z).addScaledVector(d,K_(D-.05,.45,.68)),N:d.clone().multiplyScalar(.22).add(V(0,1,0)),L:d.clone().multiplyScalar(-1)};o.rcv=H}
    H.t+=dt;const t=H.t,e=smooth(0,.85,t);if(t<1.2){const A=mixP_(this.page_(),H.M,e);this.holdS(A,'paper','far',smooth(.1,.8,t),1);this.pd={o:'pp',kind:'sheet',free:1,h:0,P:A};this.prop()}else{if(this.ppr){this.ppr=false;o.ppr=true}this.holdS(H.M,'far','far',0,1-smooth(1.35,1.95,t));if(t>2)this.hov=null}
    this.head.rotation.x+=.12*Math.sin(Math.PI*Math.min(1,t/2))},
  takes2(){const H=this.rcv;if(!H)return false;if(!H.t)return false;const t=H.t,S_=this.sn;if(H.a.hov!==H&&t<2){this.rcv=null;return false}if(t<1.2){const w=smooth(.4,1.1,t);this.holdS(H.M,'low','low',0,w);if(w>.02)this.prop();return true}const A=mixP_(H.M,this.held_(S_),smooth(1.3,2,t));this.holdS(A,'low','leaf',smooth(1.3,1.95,t),1);this.pd={o:'pp',kind:'sheet',free:1,h:0,P:A};this.prop();if(t>=1.99)this.rcv=0;return true},
  dvEnd(){const d=this.dv,k=this.kit;this.dv=null;if(!d)return;const W=d.k==='put'?d.W:null;if(d.o==='pp'){this.ppr=!W;if(W)k.n=Math.min(4,(k.n||0)+1)}else if(d.o==='ph')this.ph_=W;else{k.at=W;k.in=null;k.no=0;k.seat=W&&!W.home&&this.seat?{...this.seat}:null}if(!W&&this.act.k!=='own')this.got=1},
  /* 일감을 가지고 갈 일: 회의, 퇴근, 저녁에 도로 넣기. 남의 자리에 두고 가지는 않음 */
  takesKit(D){return this.seat?.id!==this.home||D==='meet'||D==='off'||this.kitDue(D)&&!lockBusy(this)},
  /* 일을 마쳐 캐비닛에 넣을 때 */
  kitDue(D=this.duty){const m=minuteNow();return D!=='work'&&D!=='meet'&&(m>=1110+hashOf(this.id+'eve')%50||m<430+hashOf(this.id+'morn')%20)},
  /* 일어서기 앞. 참이면 아직 앉아 있음 */
  packs(D){const k=this.kit;if(!k||this.sitK<1||this.mode!=='sit')return false;const at=this.seat?.id===this.home,go=!!(this.todo?.length||this.errand&&!this.errand.told);if(this.act.k==='own'){this.act.k='lean';this.act.t=2}if(this.dv||this.fn_||this.rcv||at&&!this.got&&(this.ppr&&k.at?.home&&!go||this.kitted&&!this.takesKit(D)&&deskSpot(this,'kit'))){this.left=.3;return true}if(this.ph_&&this.byMe(this.ph_)){this.dv={k:'get',o:'ph',t:0,W:this.ph_};this.left=1.8;return true}
    if(k.at&&this.byMe(k.at)&&!this.vs?.pl&&this.takesKit(D)){this.dv={k:'get',o:'kit',t:0,W:k.at};this.left=1.5;return true}
    /* 위에 얹힌 종이를 동료에게 건네거나 버리러 감 */if(at&&k.at?.home&&k.n&&!this.ppr&&!this.vs&&!this.bt&&!this.todo?.length&&!this.need&&!this.sum&&!this.box&&!this.pack&&!hungry(this)&&D!=='meet'&&D!=='off'&&D!=='sum'){const r=rnd(),w=go?'go':r<(k.n>2?.4:k.n>1?.12:.03)?'bin':r>1-.13*this.tr.tidy?'hand':'';if(w){this.dv={k:'get',o:'pp',t:0,W:sheetAt(this,k.n-1)};k.n--;if(w!=='go')this.todo=[()=>w==='bin'?this.do_bin():this.do_hand()];this.left=1.5;return true}}
    return false}
});
/* 손에 붙은 물건의 자리(hold.js attach 와 같은 셈) */
const LOC_=new Map(),locH=(p,kind)=>{const key=kind+p.id+p.hn;let m=LOC_.get(key);if(!m){const H=HELD[kind==='sheet'?'leaf':kind],s=p.arm[1][2],v=q=>V(-s*q[0],-q[1],-q[2]),y=v(H.y).normalize(),z=v(H.z),x=V().crossVectors(y,z).normalize();m=new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)).setPosition(v(p.palmAt(kind==='sheet'?'leaf':kind)));LOC_.set(key,m)}return m};
const PA_=V(),PS_=V(),PQ_=new THREE.Quaternion();

/* ── 캐비닛 들여다보기 ── 층을 볼 때 문을 누르면 그 칸이 열리고 다가가서 봄. 주인을 바꾸면 물건도 새 칸으로 옮겨 감. 다시 누르거나 다른 데를 누르면 닫힘 */
let lkAt=null,lkBack=null;
/* 누른 칸. 열어 둔 문짝을 눌렀으면 그 칸 */
function lockHit(e){const i=under(e);if(i?.t!=='locker')return null;const r=ray.ray,c=Math.cos(i.a),s=Math.sin(i.a),ox=r.origin.x-X(i.x),oz=r.origin.z-Z(i.z),o=[ox*c-oz*s,r.origin.y-floorY(i.lv),ox*s+oz*c],v=[r.direction.x*c-r.direction.z*s,r.direction.y,r.direction.x*s+r.direction.z*c];if(v[2]>=0)return null;const t=(LK.z+.01-o[2])/v[2],x=o[0]+v[0]*t,y=o[1]+v[1]*t;
  if(lkAt?.i===i.id){const n=lkAt.s,k=PEEP.get(i.id+'/'+n)?.k||0,A=Math.sin(k),B=Math.cos(k),hx=lockX(n)+.165,q=((hx-o[0])*A+(LK.z-o[2])*B)/(v[0]*A+v[2]*B),l=(o[0]+v[0]*q-hx)*-B+(o[2]+v[2]*q-LK.z)*A,h=o[1]+v[1]*q-lockY(n);if(q<t&&l>0&&l<LK.leaf&&h>0&&h<LK.h)return{i,s:n}}
  return{i,s:THREE.MathUtils.clamp(Math.floor(x/LK.w+4),0,7)+(y>LK.y[1]-.02?0:8)}}
function lockTap(e){const h=VIEWS[view].lv!=null&&lockHit(e);if(!h){if(!lkAt)return false;lockEnd();return true}outward('away');if(lkAt?.i===h.i.id&&lkAt.s===h.s)lockEnd();else lockTo(h.i,h.s);return true}
function lockTo(i,s){const n=i.id+'/'+s,q=PEEP.get(n);if(lkAt){const o=PEEP.get(lkAt.i+'/'+lkAt.s);if(o)o.on=false}else{read();lkBack={...cam}}lkAt={i:i.id,s};if(q)q.on=true;else PEEP.set(n,{i:i.id,s,k:0,on:true});lateOpen(false);
  /* 문짝에 가리지 않고 안이 다 보이게 앞에서 조금 왼쪽 */const tall=innerHeight>innerWidth,p=spin({x:lockX(s)+.05,z:.36},i.x,i.z,i.a),az=i.a/deg-17,h=tall?2.7:2.3;read();queue=[];ctl.maxZoom=110/h;tw={a:{...cam,open,lift,bas},b:{...cam,h,el:19,az:az+Math.round((cam.az-az)/360)*360,x:X(p.x),y:floorY(i.lv)+lockY(s)+(tall?.2:.38),z:Z(p.z),near:0,open,lift,bas},t:0,sec:calm?0:.9};$('lkList').hidden=true;lockSay()}
function lockEnd(still){if(!lkAt)return;const q=PEEP.get(lkAt.i+'/'+lkAt.s),b=lkBack;if(q)q.on=false;lkAt=lkBack=null;$('lock').hidden=true;ctl.maxZoom=28;if(still||!b)return;read();queue=[];tw={a:{...cam,open,lift,bas},b:{...b,az:b.az+Math.round((cam.az-b.az)/360)*360,open,lift,bas},t:0,sec:calm?0:.8}}
/* 이름과 주인 바꾸기 */
function lockSay(){if(!lkAt)return;const i=byId(lkAt.i),p=i&&slotOwner(i,lkAt.s),E=$('lock');E.hidden=false;E.querySelector('b').textContent=p?nameTag(p):'빈 칸';$('lkWho').textContent=p?'주인 바꾸기':'주인 정하기';$('lkWho').setAttribute('aria-expanded',!$('lkList').hidden);[...$('lkList').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===p?.id))}
function lockGrid(){const L=$('lkList'),on=L.hidden;L.hidden=!on;if(on){L.innerHTML=folk.map(p=>`<button class="card" data-id="${esc(p.id)}"><img alt="">${esc(nameTag(p))}</button>`).join('');[...L.children].forEach((b,k)=>{b.onclick=()=>{const i=lkAt&&byId(lkAt.i);if(i)lockSwap(i,lkAt.s,b.dataset.id);lockSay()};const sp=people[k];later(b.firstChild,()=>picMan(sp,'head',62,62))})}lockSay()}
/* 두 칸의 주인을 맞바꿈. 온 사옥의 칸을 적어 두어, 다른 사람의 칸은 그대로 둠 */
function lockSwap(i,s,id){const L=items.filter(o=>o.t==='locker'),M=new Map(L.map(o=>[o,Array.from({length:16},(_,n)=>slotOwner(o,n)?.id||'')])),p=manOf(id),c=p&&lockOf(p),was=M.get(i)?.[s];if(!p||was==null||was===id)return;keep();if(c)M.get(c.i)[c.s]=was;M.get(i)[s]=id;for(const[o,A]of M)o.own=A.join();save()}
$('lkWho').onclick=lockGrid;$('lkEnd').onclick=()=>lockEnd();

/* ── 캐비닛 안 ── 일감은 왼쪽 벽 꽂이에 세워 두고, 윗선반에는 저마다 두고 다니는 것 */
const rackQ=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),rackM=(s,k)=>matOf_(V(lockX(s)-LK.rack-.036,rackY(s)+.002+KITS[k].h/2,.02),rackQ);
/* 선반 물건: 바닥 가운데가 원점, 너비 .15 · 깊이 .2 · 높이 .12 안쪽 */
const KEEP={cap(o,c,d){o.pad(.13,.055,.13,0,0,-.02,c,0,0,.03);o.pad(.115,.012,.08,0,.002,.075,d,0,0,.006);o.ball(.007,.007,.007,0,.056,-.02,d)},
  flask(o,c,d){o.tube(.034,.1,0,0,0,c,.034,18);o.tube(.027,.02,0,.1,0,d,.027,18)},
  ruler(o,c,d){o.box(.028,.004,.2,-.03,0,0,c,0);o.box(.09,.012,.12,.035,0,-.01,d);o.box(.08,.002,.1,.035,.012,-.01,'#fbfaf5',0)},
  book(o,c,d){o.box(.11,.022,.155,0,0,0,c);o.box(.104,.016,.15,.004,.003,.003,'#fbfaf5',0);o.box(.1,.018,.145,.004,.022,-.002,d,25,.12)},
  album(o,c,d){o.box(.14,.03,.17,0,0,0,c);o.box(.132,.022,.166,.005,.004,.003,'#efe6d3',0);o.box(.06,.002,.045,0,.03,.01,d,0)},
  calc(o,c,d){o.pad(.085,.014,.13,0,0,0,c,0,0,.004);o.box(.066,.002,.026,0,.014,-.042,'#9fb3a5',0);for(let k=0;k<12;k++)o.box(.014,.003,.012,(k%4-1.5)*.018,.014,-.012+(k/4|0)*.022,k===11?'#d99a86':d,0)},
  umb(o,c,d){o.pad(.05,.045,.2,0,0,0,c,0,0,.02);o.rod(0,.022,.1,0,.022,.128,.006,d)},
  radio(o,c,d){o.pad(.14,.085,.05,0,0,0,c,0,0,.01);o.box(.06,.05,.004,-.03,.018,.025,'#ece6d8',0);for(const y of[.022,.048])o.rod(.042,y,.024,.042,y,.034,.011,d);o.rod(.05,.085,0,.058,.118,0,.002,'#a9afac')},
  pouch(o,c,d){o.pad(.13,.06,.07,0,0,0,c,0,0,.022);o.box(.11,.004,.006,0,.055,.02,d,0)},
  shoes(o,c,d){for(const x of[-.038,.038]){o.pad(.056,.014,.18,x,0,0,d,0,0,.006);o.pad(.052,.042,.085,x,.012,-.045,c,0,0,.02);o.pad(.05,.028,.1,x,.012,.035,c,0,0,.013)}},
  towel(o,c,d){for(let k=0;k<2;k++)o.pad(.13,.032,.16,0,k*.032,0,k?mixC(c,'#ffffff',.25):c,0,0,.014);o.box(.132,.004,.014,0,.045,.081,d,0)},
  phones(o,c,d){for(const x of[-.058,.058]){o.tube(.032,.02,x,0,.01,c,.032,18);o.tube(.024,.006,x,.02,.01,d,.024,18)}for(let k=0;k<8;k++){const a=Math.PI*(k/8),b=Math.PI*((k+1)/8);o.rod(Math.cos(a)*.06,.01,.01-Math.sin(a)*.085,Math.cos(b)*.06,.01,.01-Math.sin(b)*.085,.006,c)}},
  cam(o,c,d){o.pad(.115,.068,.045,0,0,-.01,c,0,0,.008);o.pad(.04,.016,.03,0,.066,-.01,c,0,0,.004);o.rod(0,.034,.012,0,.034,.05,.026,d);o.rod(0,.034,.05,0,.034,.053,.02,'#aebfc4')},
  clock(o,c,d){o.rod(0,.05,-.018,0,.05,.018,.048,c);o.rod(0,.05,.018,0,.05,.021,.04,'#fbfaf5');o.box(.004,.026,.002,0,.05,.021,d,0);o.box(.018,.004,.002,.008,.048,.021,d,0)},
  spk(o,c,d){o.pad(.12,.075,.07,0,0,0,c,0,0,.012);for(const x of[-.028,.028])o.rod(x,.038,.034,x,.038,.037,.022,d)},
  bloom(o,c,d){o.tube(.03,.055,0,0,0,'#ece6d8',.036,16);for(let k=0;k<7;k++){const a=k*2.4,r=k?.03:0;o.ball(.019,.017,.019,Math.cos(a)*r,.085+.008*(k%3),Math.sin(a)*r,k%2?c:mixC(c,'#ffffff',.35))}}};
function shelfMake(b,p,x,y){ownOf(p)[3].split(' ').forEach((w,n)=>{const[k,c]=w.split(':');KEEP[k]?.(at(b,x+(n?.078:-.078),y+LK.shelf+.012,-.1,(n?-1:1)*.12),c,mixC(c,'#2c2a2a',.35))})}
Object.assign(Person.prototype,{
  /* 캐비닛에 일감을 넣고(L.p) 꺼냄(L.g). 잔업이 있어 집에 가져가는 날에는 걸어 둔 가방에 넣고, 가져온 날에는 가방에서 꺼냄 */
  racks(q,{L,P,D_,x,y,r,on,w}){const k=this.kit,put=L.p!=null,t0=put?L.p:L.g;if(!k||t0==null)return;const t=q-t0,T_=1.3;if(t<0||t>T_+.4){if(this.kd){if(on&&t>T_)this.kdEnd(put);else this.kd=null}return}if(!on){this.kd=null;return}
    if(t>T_){if(this.kd)this.kdEnd(put);return}const S=KITS[k.k],d=this.kd??={o:'kit',kind:k.k,bag:this.u.kb},s=put?T_-t:t,A=this.hug_(),R=d.bag?{C:P(x+LK.bag,y+.02+S.w/2,.045),N:D_(1,0),L:D_(0,-1)}:{C:P(x-LK.rack-.036,r+.002+S.h/2,.02),N:D_(1,0),L:V(0,1,0)},O=d.bag?{C:P(x+LK.bag,y+.3+S.w/2,.24),N:D_(1,0),L:D_(0,-1)}:{C:P(x-LK.rack+.012,r+.03+S.h/2,.37),N:D_(1,0),L:V(0,1,0)},g1=smooth(.24,.72,s),g2=smooth(.66,1.28,s),H=g2>0?mixP_({C:R.C.clone().lerp(O.C,g1),N:O.N,L:O.L},A,g2):{...R,C:R.C.clone().lerp(O.C,g1)},/* 손은 물건의 바깥쪽 끝을 잡았다가 가운데로 */F=V().crossVectors(H.L,H.N),sh=.115*(1-g2);
    this.spread(1,k.k,H.C.clone().addScaledVector(F,-sh-.16*(1-smooth(0,.24,s))),H.N,H.L,smooth(0,.26,s)*w,undefined,V(.22,-1,-.5));d.free=1;d.P=H;d.h=smooth(1.0,1.26,s);this.prop()},
  kdEnd(put){const k=this.kit,d=this.kd;this.kd=null;k.at=null;k.in=put?d.bag?'bag':'lock':null;this.kt0=0},
  /* 일감만 넣거나 꺼내러 캐비닛에 다녀옴 */
  do_kit(put){const c=lockOf(this),k=this.kit;if(!c||(this.lt=(this.lt||0)+1)>5){this.lt=0;k.at=null;k.in=put?'lock':null;return false}if(!lineAt(c.i).some(e=>e.p===this)&&lockBusy(this)){this.lt--;this.stay('idle',null,2+rnd()*2);return true}
    const by=closeTo(this,c);if(by&&!myTurn(this,c)){this.lt--;shoo(this,c);return this.linger(c)}return this.atDoor(put?'kitin':'kitout',put?{p:1.35,z:2.7,T:4.35}:{g:1.35,z:2.75,T:4.4},c,by)},
  /* 서 있을 때: 손에 든 일감은 책상이나 캐비닛으로, 아침에는 캐비닛에서 꺼냄. 두고 온 일감은 그 자리에 가서 가져옴 */
  lacks(D){const k=this.kit;return!!k?.in&&D!=='meet'&&D!=='off'&&(this.kt0||0)<6&&!this.kitDue(D)},
  brings(D){const k=this.kit;if(!k||this.box||this.hk||this.coat||this.nite||this.wet||this.tale||this.going)return false;const home=()=>byId(this.home)&&!taken({id:this.home,n:0},this)&&this.toSeat({id:this.home,n:0}),due=this.kitDue(D);
    /* 손에 남은 종이는 제 책상에 가져다 둠 */if(this.ppr){if(this.todo?.length||this.errand)return false;if((this.pno=(this.pno||0)+1)<4&&k.at?.home&&home())return true;if(this.do_bin())return true;this.ppr=false}this.pno=0;
    if(this.kitted){if(D==='meet'||D==='off'||this.sum)return false;if(due)return this.do_kit(true);return home()||this.do_kit(true)}
    if(D==='off'||D==='meet'||this.sum||this.need||this.todo?.length||this.vs||this.bt||this.tome||this.back||this.errand||this.hi5||drowsy(this))return false;if(k.in){if(!this.lacks(D))return false;this.kt0=(this.kt0||0)+1;return this.do_kit(false)}
    if(k.at&&!k.at.home&&k.seat&&!taken(k.seat,this)&&(k.no=(k.no||0)+1)<4)return this.toSeat(k.seat);if(k.at&&!k.at.home){k.at=deskSpot(this,'kit');k.in=k.at?null:'lock'}
    return due&&!this.vs&&!lockBusy(this)&&rnd()<.6&&home()}
});
/* 어긋난 것을 바로잡음: 책상이 옮겨지면 놓인 것도 따라가고, 갑자기 자리를 뜬 사람은 휴대폰을 주머니에 넣은 것으로 */
function ownCare(p){const k=p.kit;if(!k){p.ppr=false;return}/* 화면은 들고 볼 때만 켜짐 */p.kitlit=k.k==='tab'&&p.act.k==='own'&&p.mode==='sit';if(p.act.k!=='own')p.st2=0;if(p.away){p.ppr=false;p.rcv=p.hov=null}if(p.kd&&p.mode!=='use')p.kd=null;if(p.away){p.ph_=null;p.dv=null;if(!k.in&&(!k.at||p.duty==='off')){k.at=null;k.in=homework(p)?'bag':'lock'}return}
  if(k.at?.home&&!p.dv){const W=deskSpot(p,'kit');if(W)k.at=W;else{k.at=null;k.in='lock'}}if(p.ph_&&!p.dv){if(!p.byMe(p.ph_)&&(p.sitK<=0||p.seat?.id!==p.home))p.ph_=null;else if(p.ph_.home)p.ph_=deskSpot(p,'ph')}}

